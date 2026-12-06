#!/usr/bin/env node
// ROW B-8b15 (主开发 r7994 / r7995 / r8038): A PRESS ON A COVERED TARGET IS REFUSED BY NAME BEFORE THE DRIVER RUNS — fast, PURE + a CDP
// stand-in. ① the ONE rule (src/browser-cover.js coverVerdict) over the TEN + THREE measured scenes' facts (rows 2314 / 2321 at the
// probe, agent-browser 0.38.2, Chrome 154.0.8037.57: the table of record) and every doubt; RED: the driver's own rule (a frame's node
// and an ancestor's pseudo-element never block) passes both holes. ② the place of a frame's target in the top page (probe ⑪'s numbers).
// ③ the walk (COVER_WALK_FN) over a stand-in DOM: inside / through shadow roots / a label / a dialog cover / a pseudo-element's owner.
// ④ THE READ (src/server/browser-cover-read.js readCover) over a CDP stand-in in the scenes' shapes: the verdict each gives, READS ONLY
// (r7995 (3): no input, no scroll, no focus, no overlay; the two evaluated functions are its own), a read past its bound «not judged».
// ⑥ B-8b15 stage 1 (主开发 r9026 / r9031 / r9050 / r9092 / r9094): the ref's resolution and the cover read each keep their OWN bounded short
// socket, and each end — told on every road, hard when it was — goes through the watch's ONE door before the press returns; a 5 MiB
// attribute is refused by the bound's name; a browser that lets go late is read again; THE BELT reads the verb's own tab — the REAL
// watch over a stand-in that drops a target's environment at ANY session's end; each with its red.
// The route and the CLI over the real hub: scripts/test-browser-stuck.mjs ③v (heavy). The real driver: test-browser-x-picture ⑩ (box).
// Run: node scripts/test-browser-cover.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any code
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const CV = require('../src/browser-cover.js');
const CR = require('../src/server/browser-cover-read.js');
const fs = require('node:fs');
const path = require('node:path');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(): the leg name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } };
const J = (x) => JSON.stringify(x);

console.log('— ① the ONE rule over the measured scenes (rows 2314 / 2321) and every doubt');
const base = { resolved: true, placed: true, inView: true };
const SCENES = [
  // [scene, facts, the verdict]  — the measured hit in the comment (the top page's DOM.getNodeForLocation at the centre)
  ['full', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: false, dialog: true } }, 'covered:dialog'],            // div#cov[role=dialog]
  ['centreFree', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: true } }, 'clear'],                                // button#t
  ['centreCovered', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: false, dialog: true } }, 'covered:dialog'],   // div#cov[role=dialog]
  ['frame', { ...base, targetFrame: 'child', hit: { kind: 'other_frame', dialog: true } }, 'covered:dialog'],                         // the top's div#cov over a same-origin frame's target
  ['peNone', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: true } }, 'clear'],                                    // button#t (pointer-events honoured)
  ['shadowOpen', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: false, dialog: true } }, 'covered:dialog'],      // div#scov[role=dialog] in #shost's open root
  ['shadowClosed', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: false, dialog: true } }, 'covered:dialog'],    // …its closed root
  ['xframeCover', { ...base, targetFrame: 'top', hit: { kind: 'other_frame', dialog: true } }, 'covered:dialog'],                   // div#xdlg inside a same-site frame over the target
  ['xframeTarget (HOLE, same site)', { ...base, targetFrame: 'child', hit: { kind: 'other_frame', dialog: true } }, 'covered:dialog'], // the top's dialog — the driver said Done, the press LANDED ON IT
  ['pseudoCover (HOLE)', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', pseudo: true, pseudoOwnerInside: false, pseudoOwnerAncestor: true, pseudoCoversTarget: true } }, 'covered:element'], // body::after, its own box wholly over the target (r8212 (d)) — the driver said Done, the press landed on the body
  ['oopFree', { ...base, targetFrame: 'oop', hit: { kind: 'owner' } }, 'not_judged:other_site_frame'],                                // iframe#f (the frame holding the target): never refused
  ['oopUnder (HOLE, another site)', { ...base, targetFrame: 'oop', hit: { kind: 'other_frame', dialog: true } }, 'covered:dialog'],  // the top's dialog — the driver said Done, the press went THROUGH it
  ['oopCover', { ...base, targetFrame: 'top', hit: { kind: 'same_frame', inside: false, dialog: false } }, 'covered:element'],       // iframe#xcov (another site's frame over the target)
];
const say = (v) => (v.state === 'covered' ? `covered:${v.role}` : v.state === 'not_judged' ? `not_judged:${v.why}` : v.state);
const got = SCENES.map(([n, f, want]) => ({ n, want, got: say(CV.coverVerdict(f)) }));
ok(got.every((x) => x.got === x.want), `① the ONE rule (r8038) over the 13 measured scenes: covered where the top page's own hit is not the target, inside it, its label or the frame holding it — the three holes included; never a refusal inside another site's frame`, got.filter((x) => x.got !== x.want));
const DOUBTS = [[{ ...base, tooLarge: true }, 'too_large'] /* B-8b15 stage 1 (r9092): a page's answer past the read's own socket bound */, [{ ...base, hit: { kind: 'same_frame', pseudo: true, pseudoOwnerInside: false, pseudoOwnerAncestor: true, pseudoCoversTarget: false } }, 'ancestor'], [{ ...base, hit: { kind: 'same_frame', inside: false, hostLight: true } }, 'host_light'], [{ ...base, scrolled: true }, 'scrolled'], [{ ...base, hit: { kind: 'same_frame', inside: false, ancestor: true, dialog: true } }, 'ancestor'], [{ frameContext: true, ...base }, 'frame_context'], [{ ...base, timedOut: true }, 'bound'], [{ resolved: false }, 'unresolved'], [{ resolved: true, placed: false }, 'unplaced'], [{ resolved: true, placed: true, inView: false }, 'out_of_view'], [{ ...base, hit: null }, 'no_hit'], [{ notWatched: true }, 'not_watched'], [null, 'no_read']];
const dg = DOUBTS.map(([f, why]) => ({ why, got: say(CV.coverVerdict(f)) }));
ok(dg.every((x) => x.got === `not_judged:${x.why}`), '① every doubt is «not judged» by its closed reason (r7995 (1): never refused on a doubt): a scrolled or zoomed top page until measured (r8201 (1)), a hit that is an ANCESTOR of the target (r8201 (2)), the driver in a frame, the bound, not resolved, not placed, out of view, no hit, not watched, no read', dg);
ok(J(CV.PRESS_GUARDED) === J(['click', 'dblclick']) && CV.guardOf('check') === 'unmeasured' && CV.guardOf('uncheck') === 'unmeasured' && ['hover', 'focus', 'fill', 'type', 'select', 'scrollintoview', 'batch', 'open'].every((v) => CV.guardOf(v) === null),
  '① r7995 (5): the read guards click and dblclick (the measured presses); check / uncheck are said «not judged» until measured; hover, focus, fill, type, select, scrollintoview, batch press nothing here');
{ // RED: the driver's own rule — its frame walk stops at another frame, and an ancestor of the target (body::after's owner) never blocks
  const src = fs.readFileSync(path.join(REPO, 'src/browser-cover.js'), 'utf8');
  const M = mutantCopies('browser-cover', REPO);
  let red = anchored(src, "  if (h.kind === 'other_frame') return covered();\n", "  if (h.kind === 'other_frame') return { state: 'clear', role: null, why: null };\n", 'the driver: another frame never blocks');
  red = anchored(red, "  if (h.pseudo === true) return h.pseudoOwnerInside === true ? { state: 'clear', role: null, why: null } : h.pseudoOwnerAncestor === true ? (h.pseudoCoversTarget === true ? covered() : nj('ancestor')) : covered();\n", "  if (h.pseudo === true) return { state: 'clear', role: null, why: null };\n", 'the driver: an ancestor never blocks');
  const R = M.load('src/browser-cover.js', red, 'driver-rule');
  const holes = SCENES.filter(([n]) => /HOLE/.test(n)).map(([n, f]) => ({ n, got: say(R.coverVerdict(f)) }));
  ok(holes.length === 3 && holes.every((x) => x.got === 'clear'), `① RED (the driver's own rule, today's «Done»): the three holes pass as clear — ${holes.map((x) => x.n.split(' ')[0] + ' ' + x.got).join(', ')}`, holes);
}
ok(CV.coverText('dialog') === 'The target is covered at its click point by a dialog: dismiss it or deal with it first, then press again. Nothing was pressed.' && /by another element:/.test(CV.coverText('element')) && !/land/.test(CV.coverText('dialog') + CV.coverText('element')),
  '① the agent\'s sentence: the cover by its CLOSED word, the way out, «nothing was pressed» — never where a press «would land» (r8038), never a page\'s value');
ok(J(CV.coverRecord({ state: 'covered', role: 'dialog', why: 'x' }, 12.4)) === J({ state: 'covered', role: 'dialog', why: null, ms: 12 }) && J(CV.coverRecord({ state: 'not_judged', why: 'bound' }, 601)) === J({ state: 'not_judged', role: null, why: 'bound', ms: 601 }) && CV.coverRecord({ state: 'hmm' }, 1) === null && CV.coverRecord({ state: 'not_judged', why: '<script>' }, 1).why === null,
  '① the record a step carries is CLOSED: a state, a role word, a reason word, a time — nothing else passes');
{ // the steps window's words, en / zh / ja (each a dictionary row)
  const zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const words = [CV.stepWord({ state: 'covered', role: 'dialog' }), CV.stepWord({ state: 'covered', role: 'element' }), CV.stepWord({ state: 'not_judged', why: 'bound' })];
  ok(words.every((w) => w && zh[w] && ja[w] && zh[w] !== w && ja[w] !== w) && CV.stepWord({ state: 'clear' }) === '', '① the step\'s words (covered by a dialog / another element — not pressed; not judged) are en / zh / ja rows; a clear press says nothing', words.map((w) => [w, zh[w], ja[w]]));
}

console.log('— ② the place of a frame\'s target in the top page (probe ⑪, row 2321: owner (45,61) + the centre (160,125) = (205,186), and the press landed there)');
{
  const q = [45, 61, 445, 61, 445, 361, 45, 361];
  const p1 = CV.placeInTop({ owner: q, local: { x: 100, y: 100, w: 120, h: 50 }, frame: { w: 400, h: 300 } });
  const rot = CV.placeInTop({ owner: [45, 61, 445, 71, 435, 371, 35, 361], local: { x: 100, y: 100, w: 120, h: 50 }, frame: { w: 400, h: 300 } });
  const scaled = CV.placeInTop({ owner: [45, 61, 245, 61, 245, 211, 45, 211], local: { x: 100, y: 100, w: 120, h: 50 }, frame: { w: 400, h: 300 } });
  const off = CV.placeInTop({ owner: q, local: { x: 390, y: 100, w: 40, h: 50 }, frame: { w: 400, h: 300 } });
  ok(p1.placed && p1.x === 205 && p1.y === 186 && !rot.placed && !scaled.placed && !off.placed, '② the owner\'s content box + the target\'s centre in its frame = (205,186) as measured; a turned frame, a frame scaled to its box, a centre outside the frame\'s view: NOT placed (not judged)', { p1, rot, scaled, off });
  ok(J(CV.centreInView({ x: 100, y: 100, w: 120, h: 50 }, { w: 1280, h: 800 })) === J({ x: 160, y: 125 }) && CV.centreInView({ x: 100, y: 900, w: 120, h: 50 }, { w: 1280, h: 800 }) === null && CV.centreInView({ x: 1, y: 1, w: 0, h: 5 }, { w: 9, h: 9 }) === null
    && CV.centreInView({ x: 100, y: 780, w: 120, h: 50 }, { w: 1280, h: 800 }) === null && !CV.placeInTop({ owner: [45, 61, 445, 61, 445, 361, 45, 361], local: { x: 100, y: 270, w: 120, h: 50 }, frame: { w: 400, h: 300 } }).placed,
    '② r8201 (3): a target WHOLLY in view gives its centre; one half below the fold (its centre still in view), below it, empty, or half out of its frame\'s view gives none (the driver may scroll it before it presses: not judged)');
  const slot = { unknown: null, tid: 'T1', seq: 4 }, refs = { seq: 4, navSeq: 2 };
  const fresh = CV.refsFresh({ slot, tabId: 'T1', refs, navSeq: 2 }), navd = CV.refsFresh({ slot, tabId: 'T1', refs, navSeq: 3 }), other = CV.refsFresh({ slot, tabId: 'T2', refs, navSeq: 2 }), older = CV.refsFresh({ slot: { ...slot, seq: 5 }, tabId: 'T1', refs, navSeq: 2 }), moved = CV.refsFresh({ slot: { ...slot, unknown: 'moved' }, tabId: 'T1', refs, navSeq: 2 });
  const pending = CV.refsFresh({ slot: { unknown: false, tid: null, seq: 4 }, tabId: 'T1', refs, navSeq: 2 }); // r8472: the real road's slot (no tab named by the audit) — read only after the fill's road adopts it
  const srcF = fs.readFileSync(path.join(REPO, 'src/browser-cover.js'), 'utf8');
  const Rf = mutantCopies('browser-cover-fresh', REPO).load('src/browser-cover.js', anchored(srcF, " && (refs.navSeq ?? 0) === (navSeq || 0));", ');', 'the guard without the navigation'), 'refs-no-nav');
  ok(fresh && !navd && !other && !older && !moved && !pending && Rf.refsFresh({ slot, tabId: 'T1', refs, navSeq: 3 }) === true,
    '② r8201 (7): THE REF ROAD\'s GUARD — a ref is read only from the newest snapshot of THIS tab, not navigated since (another tab, an older snapshot, a tab mover, a navigation: never read). RED: the guard without its navigation check reads a navigated page\'s ref', { fresh, navd, other, older, moved, pending });
  // r8478 (1): a PENDING slot's refs are read AS THEY STAND (no adoption) — only when no tab mover came since its note (its epoch, the same
  // before and after the read's own tab look), and this tab was in its scope at the note and has not navigated since
  const pend = { unknown: false, tid: null, epoch: 7 };
  const pf = (o) => CV.pendingFresh({ slot: pend, epoch0: 7, epoch1: 7, navSeqAtNote: 3, navSeq: 3, ...o });
  const pt = { ok: pf({}), navigated: pf({ navSeq: 4 }), moverBefore: pf({ epoch0: 8, epoch1: 8 }), moverDuring: pf({ epoch1: 8 }), notInScope: pf({ navSeqAtNote: null }), navAtVerb: pf({ navSeqAtNote: -1 }), unknown: pf({ slot: { ...pend, unknown: true } }), adopted: pf({ slot: { ...pend, tid: 'T1' } }) };
  ok(pt.ok && !pt.navigated && !pt.moverBefore && !pt.moverDuring && !pt.notInScope && !pt.navAtVerb && !pt.unknown && !pt.adopted,
    '② r8478 (1): a PENDING snapshot is read as it stands only while it is this tab\'s at its present navigation and no tab mover came since its note — never after a navigation, a mover (before or during the read), out of its scope, an unknown slot, or once adopted (then the adopted road reads it)', pt);
  const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  ok(dsrc.includes("if (!CV.refsFresh({ slot: s, tabId: e.targetId, refs, navSeq: e.navSeq })) return out({});"), '② …and coverAt stands on that one guard (pinned)');
  // r8495 (3): the read's PENDING road stands on the pending judge, and coverAt's own body never adopts (no snapshotForFill in it)
  const coverBody = dsrc.slice(dsrc.indexOf('  async function coverAt('), dsrc.indexOf('\n  }\n', dsrc.indexOf('  async function coverAt(')));
  ok(coverBody.length > 0 && coverBody.includes("} else if (CV.pendingFresh({ slot: s, epoch0: ep0, epoch1: ep1, navSeqAtNote: s && s.navSeqs && s.navSeqs.has(e.targetId) ? s.navSeqs.get(e.targetId) : null, navSeq: e.navSeq })) specs = s.specs;") && !coverBody.includes('snapshotForFill('),
    '② r8495 (3): …and coverAt reads a pending slot through the pending judge (pinned), its body adopting nothing (no snapshotForFill)', { coverBody: coverBody.length });
}

console.log('— ③ the walk over a stand-in DOM (one function, booleans only)');
{
  const mk = (doc) => (name, parent, attrs = {}, extra = {}) => ({ nodeType: 1, localName: name, parentNode: parent, ownerDocument: doc, getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null), labels: null, ...extra });
  const doc = { at: null, elementFromPoint() { return this.at; } };
  const el = mk(doc);
  const html = el('html', null), body = el('body', html), t = el('button', body), inner = el('span', t);
  const lab = el('label', body); t.labels = [lab]; const labText = { nodeType: 3, parentNode: lab };
  const dlg = el('div', body, { role: 'dialog' }), inDlg = el('p', dlg), dialogEl = el('dialog', body), modal = el('div', body, { 'aria-modal': 'true' }), modalKid = el('span', modal), plain = el('div', body);
  const host = el('div', body), root = { nodeType: 11, parentNode: null, host }, scov = el('div', root, { role: 'alertdialog' });
  const host2 = el('div', body), root2 = { nodeType: 11, parentNode: null, host: host2 }, t2 = el('button', root2), t2kid = el('i', t2);
  const walk = vm.runInNewContext('(' + CV.COVER_WALK_FN + ')', { Array, String });
  const W = (target, hit, pseudo = false) => walk.call(target, hit, 5, 5, pseudo);
  const r = {
    self: W(t, t), inner: W(t, inner), label: W(t, labText), dialog: W(t, inDlg), dialogEl: W(t, dialogEl), modal: W(t, modalKid), plain: W(t, plain), shadowCover: W(t, scov), inShadow: W(t2, t2kid),
  };
  doc.at = body; const pBody = W(t, null, true); doc.at = inner; const pOwn = W(t, null, true);
  ok(r.self.inside && r.inner.inside && !r.inner.label && r.label.label && !r.label.inside && !r.dialog.inside && r.dialog.dialog && r.dialogEl.dialog && r.modal.dialog && !r.plain.inside && !r.plain.dialog && !r.shadowCover.inside && r.shadowCover.dialog && r.inShadow.inside,
    '③ the walk: the target and inside it (through its own shadow root) are inside; a label is a label; a cover inside role=dialog / alertdialog (a closed root\'s, read up through its host), a <dialog>, an aria-modal ancestor is «a dialog»; any other element is «another element»', r);
  ok(pBody.pseudoOwnerInside === false && pBody.owner === true && pBody.inside === false && pOwn.pseudoOwnerInside === true, '③ a pseudo-element: its owner is the element at the point — body::after (the backdrop) is owned OUTSIDE the target; the target\'s own ::after is inside it', { pBody, pOwn });
  ok(Object.values(r).concat([pBody, pOwn]).every((x) => Object.values(x).every((v) => typeof v === 'boolean')), '③ the walk answers booleans only (never a page\'s value: r7995 (4))');
  // r8201 (2): A WEB COMPONENT's BUTTON WHOSE WORDS ARE SLOTTED — <x-btn>«Save»</x-btn>, its shadow root holding <button><slot></slot></button>:
  // the centre's hit is the slotted text, whose parent is the HOST (outside the button) and whose assigned slot is inside it
  const xh = el('x-btn', dlg), xroot = { nodeType: 11, parentNode: null, host: xh }, xbtn = el('button', xroot), xslot = el('slot', xbtn);
  const xtxt = { nodeType: 3, parentNode: xh, assignedSlot: xslot };
  const sl = W(xbtn, xtxt), hostHit = W(xbtn, xh);
  const vSl = CV.coverVerdict({ ...base, targetFrame: 'top', hit: { kind: 'same_frame', ...sl } }), vHost = CV.coverVerdict({ ...base, targetFrame: 'top', hit: { kind: 'same_frame', ...hostHit } });
  // RED, built from TODAY's own text by anchored edits (r8229: never an old git object — it forms on every machine): the walk and the
  // rule as they stood at 168aba426 — no slot climbed, no ancestor doubt, no host-light doubt
  const SRC0 = fs.readFileSync(path.join(REPO, 'src/browser-cover.js'), 'utf8');
  let OLD = anchored(SRC0, "n.assignedSlot ? n.assignedSlot : n.parentNode ? n.parentNode", "n.parentNode ? n.parentNode", 'the walk of 168aba426: no slot climbed');
  OLD = anchored(OLD, "  if (h.ancestor === true) return nj('ancestor');\n", '', 'the rule of 168aba426: no ancestor doubt');
  OLD = anchored(OLD, "  if (h.hostLight === true) return nj('host_light');\n", '', 'the rule of 168aba426: no host-light doubt');
  const Mold = mutantCopies('browser-cover-old', REPO).load('src/browser-cover.js', OLD, 'the walk and rule of 168aba426');
  const oldWalk = vm.runInNewContext('(' + Mold.COVER_WALK_FN + ')', { Array, String });
  const oldSl = oldWalk.call(xbtn, xtxt, 5, 5, false);
  const vOld = Mold.coverVerdict({ ...base, targetFrame: 'top', hit: { kind: 'same_frame', ...oldSl } });
  // r8212 (1): an ICON drawn as a pseudo-element on the component's inner button — the document answers the HOST, the target's own
  // root answers the button: clear. (2): a CLOSED root's slotted ELEMENT label — no slot is answered, the label lies in the host's
  // light tree: a doubt, never a cover
  const croot = { nodeType: 11, parentNode: null, host: null, at: null, elementFromPoint() { return this.at; } };
  const ch = el('x-btn', dlg); croot.host = ch; const cbtn = el('button', croot, {}, { getRootNode: () => croot }); croot.at = cbtn;
  doc.at = ch; const icon = W(cbtn, null, true);
  const clabel = el('span', ch); // slotted under a CLOSED root: its assignedSlot is null
  const closedLab = W(cbtn, clabel);
  const vIcon = CV.coverVerdict({ ...base, targetFrame: 'top', hit: { kind: 'same_frame', pseudo: true, ...icon } }), vClosed = CV.coverVerdict({ ...base, targetFrame: 'top', hit: { kind: 'same_frame', ...closedLab } });
  ok(icon.pseudoOwnerInside === true && vIcon.state === 'clear' && closedLab.hostLight === true && vClosed.state === 'not_judged' && vClosed.why === 'host_light',
    '③ r8212: an icon pseudo-element on a component\'s inner button is owned INSIDE it (asked of the target\'s own root, not the document that answers the host): clear; a CLOSED root\'s slotted label element (no slot answered) lies in the host\'s light tree: not judged, never covered', { icon, vIcon, closedLab, vClosed });
  ok(sl.inside === true && vSl.state === 'clear' && hostHit.ancestor === true && vHost.state === 'not_judged' && vHost.why === 'ancestor' && oldSl.inside === false && vOld.state === 'covered' && vOld.role === 'dialog',
    `③ r8201 (2): a component's button whose words are SLOTTED — the walk climbs the flat tree (the text's slot is inside the button): clear; a hit on the host (an ancestor of the button) is a doubt, never a cover. RED: the walk of 168aba426 read the slotted text as outside the button, inside the site's dialog (covered by «a dialog»: an ordinary press refused)`, { sl, vSl, hostHit, vHost, oldSl, vOld });
}

console.log('— ④ THE READ over a CDP stand-in in the scenes\' shapes (reads only; bounded)');
const READS = new Set(['DOM.enable', 'DOM.getDocument', 'DOM.querySelectorAll', 'DOM.describeNode', 'Page.createIsolatedWorld', 'DOM.resolveNode', 'Runtime.callFunctionOn', 'DOM.getFrameOwner', 'DOM.getBoxModel', 'Page.getLayoutMetrics', 'DOM.getNodeForLocation']);
const standIn = (sc) => {
  const calls = [];
  const mkSend = (who) => async (m, p = {}) => {
    calls.push({ who, m, fn: p.functionDeclaration || null, world: p.worldName || null });
    if (sc.slowMs) await new Promise((r) => setTimeout(r, sc.slowMs));
    switch (m) {
      case 'DOM.enable': return { result: {} };
      case 'DOM.getDocument': return { result: { root: { nodeId: 1 } } };
      case 'DOM.querySelectorAll': return { result: { nodeIds: sc.qsa || [5] } };
      case 'DOM.describeNode': return p.nodeId ? { result: { node: { backendNodeId: 50 } } } : { result: { node: { nodeName: 'X', ...(sc.pseudo && Number(p.backendNodeId) === (sc.hit && sc.hit.backendNodeId) ? { pseudoType: 'after' } : {}) } } };
      case 'Page.createIsolatedWorld': return { result: { executionContextId: who === 'frame' ? 21 : 11 } };
      case 'DOM.resolveNode': return { result: { object: { objectId: `o-${p.backendNodeId}-${p.executionContextId}` } } };
      case 'Runtime.callFunctionOn':
        if (p.functionDeclaration === CR.RECT_FN) return { result: { result: { value: sc.rect } } };
        if (p.functionDeclaration === CV.COVER_WALK_FN) return { result: { result: { value: sc.walk || { inside: false, label: false, dialog: false, pseudoOwnerInside: false, owner: true } } } };
        return { error: { message: 'not stood in' } };
      case 'DOM.getFrameOwner': return { result: { backendNodeId: sc.ownerBid || 900 } };
      case 'DOM.getBoxModel': return { result: { model: { content: sc.ownerQuad || [45, 61, 445, 61, 445, 361, 45, 361] } } };
      case 'Page.getLayoutMetrics': return { result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800 } } };
      case 'DOM.getNodeForLocation': return { result: sc.hit };
      default: return { error: { message: 'not stood in' } };
    }
  };
  return { send: mkSend('top'), attach: async () => ({ send: mkSend('frame') }), calls };
};
const TOP = 'F'.repeat(32);
const topRect = { x: 100, y: 100, w: 120, h: 50, vw: 1280, vh: 800 }, frameRect = { x: 100, y: 100, w: 120, h: 50, vw: 400, vh: 300 };
const READ_SCENES = [
  ['a top target under a dialog', { entry: { backendNodeId: 50, frameId: TOP }, sc: { rect: topRect, hit: { backendNodeId: 70, frameId: TOP }, walk: { inside: false, label: false, dialog: true, pseudoOwnerInside: false, owner: true } } }, 'covered:dialog'],
  ['a top target free', { entry: { backendNodeId: 50, frameId: TOP }, sc: { rect: topRect, hit: { backendNodeId: 50, frameId: TOP }, walk: { inside: true, label: false, dialog: false, pseudoOwnerInside: false, owner: true } } }, 'clear'],
  ['a backdrop body::after', { entry: { backendNodeId: 50, frameId: TOP }, sc: { rect: topRect, pseudo: true, hit: { backendNodeId: 71, frameId: TOP }, walk: { inside: false, label: false, dialog: false, pseudoOwnerInside: false, owner: true } } }, 'covered:element'],
  ['a same-site frame\'s target under the top dialog', { entry: { backendNodeId: 50, frameId: 'C1', inFrame: true, parentFrameId: TOP }, sc: { rect: frameRect, hit: { backendNodeId: 70, frameId: TOP } } }, 'covered:element'],
  ['another site\'s frame, nothing over it (the top hit is its owner)', { entry: { backendNodeId: 50, frameId: 'O1', frameTargetId: 'O1', parentFrameId: TOP }, sc: { rect: frameRect, ownerBid: 900, hit: { backendNodeId: 900, frameId: TOP } } }, 'not_judged:other_site_frame'],
  ['another site\'s frame under the top dialog', { entry: { backendNodeId: 50, frameId: 'O1', frameTargetId: 'O1', parentFrameId: TOP }, sc: { rect: frameRect, ownerBid: 900, hit: { backendNodeId: 70, frameId: TOP }, walk: { inside: true, label: false, dialog: true, pseudoOwnerInside: false, owner: true } } }, 'covered:dialog'],
  ['a frame inside a frame', { entry: { backendNodeId: 50, frameId: 'C2', inFrame: true, parentFrameId: 'C1' }, sc: { rect: frameRect, hit: { backendNodeId: 70, frameId: TOP } } }, 'not_judged:unplaced'],
  ['a turned frame', { entry: { backendNodeId: 50, frameId: 'C1', inFrame: true, parentFrameId: TOP }, sc: { rect: frameRect, ownerQuad: [45, 61, 445, 71, 435, 371, 35, 361], hit: { backendNodeId: 70, frameId: TOP } } }, 'not_judged:unplaced'],
  ['a target below the fold', { entry: { backendNodeId: 50, frameId: TOP }, sc: { rect: { ...topRect, y: 1200 }, hit: { backendNodeId: 70, frameId: TOP } } }, 'not_judged:out_of_view'],
  ['a selector matching two', { selector: '.btn', sc: { qsa: [5, 6], rect: topRect, hit: { backendNodeId: 70, frameId: TOP } } }, 'not_judged:unresolved'],
  ['a selector matching one, free', { selector: '#t', sc: { rect: topRect, hit: { backendNodeId: 50, frameId: TOP }, walk: { inside: true, label: false, dialog: false, pseudoOwnerInside: false, owner: true } } }, 'clear'],
];
const rr = [];
for (const [n, x, want] of READ_SCENES) {
  const S = standIn(x.sc);
  const facts = await CR.readCover({ send: S.send, attach: S.attach, topFrameId: TOP, entry: x.entry || null, selector: x.selector || null, deadline: Date.now() + 5000 });
  rr.push({ n, want, got: say(CV.coverVerdict(facts)), stray: S.calls.filter((c) => !READS.has(c.m) || (c.m === 'Runtime.callFunctionOn' && c.fn !== CR.RECT_FN && c.fn !== CV.COVER_WALK_FN) || (c.m === 'Page.createIsolatedWorld' && c.world !== CR.WORLD)).map((c) => c.m) });
}
ok(rr.every((x) => x.got === x.want), '④ the read over the stand-in gives each scene\'s verdict: covered (a dialog, the backdrop, the top\'s dialog over a frame\'s target of either site), clear (the target itself), not judged (another site\'s frame holding the target, a frame in a frame, a turned frame, below the fold, a selector that is not one element)', rr.filter((x) => x.got !== x.want));
ok(rr.every((x) => x.stray.length === 0), '④ r7995 (3): THE READ ONLY READS — every CDP method a read (DOM / Page reads, its own isolated world), the only evaluated functions its own two (the rect, the walk): no input, no scroll, no focus, no highlight', rr.filter((x) => x.stray.length));
{ // the bound: a stand-in answering every ask 40 ms late against a 60 ms deadline
  const S = standIn({ slowMs: 40, rect: topRect, hit: { backendNodeId: 70, frameId: TOP } });
  const t0 = Date.now();
  const facts = await CR.readCover({ send: S.send, attach: S.attach, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: t0 + 60 });
  const v = CV.coverVerdict(facts);
  const asked = S.calls.map((c) => c.m); // (no wall-clock bound in a fast suite: the read is judged by what it ASKED — it stops at its bound)
  ok(v.state === 'not_judged' && v.why === 'bound' && !asked.includes('DOM.getNodeForLocation') && asked.length <= 5, `④ a read past its bound is «not judged» (bound) and stops asking: ${asked.length} asks, never the hit (${asked.join(', ')})`, { facts, v, asked });
}

{ // r8201 (1): a top page SCROLLED (or zoomed) ⇒ not judged, and the hit is never asked
  const S = standIn({ rect: topRect, hit: { backendNodeId: 70, frameId: TOP } });
  const send = async (m, p) => (m === 'Page.getLayoutMetrics' ? { result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800, pageX: 0, pageY: 300 }, cssVisualViewport: { scale: 1, zoom: 1 } } } : S.send(m, p));
  const v1 = CV.coverVerdict(await CR.readCover({ send, attach: S.attach, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: Date.now() + 5000 }));
  const send2 = async (m, p) => (m === 'Page.getLayoutMetrics' ? { result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800, pageX: 0, pageY: 0 }, cssVisualViewport: { scale: 1.5 } } } : S.send(m, p));
  const v2 = CV.coverVerdict(await CR.readCover({ send: send2, attach: S.attach, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: Date.now() + 5000 }));
  ok(v1.state === 'not_judged' && v1.why === 'scrolled' && v2.state === 'not_judged' && v2.why === 'scrolled' && !S.calls.some((c) => c.m === 'DOM.getNodeForLocation'), '④ r8201 (1): a top page scrolled down, or zoomed, is not judged — the hit is never asked until the box has measured which coordinates the call takes', { v1, v2 });
}
{ // r8201 (4): ONE isolated world a page — two reads over one page's kept worlds make one; (7): the session closed on EVERY way out
  const kept = new Map(); const worlds = { get: (f) => kept.get(f) || null, set: (f, id) => kept.set(f, id) };
  const S = standIn({ rect: topRect, hit: { backendNodeId: 50, frameId: TOP }, walk: { inside: true, label: false, dialog: false, pseudoOwnerInside: false, owner: true } });
  let closed = 0; const close = async () => { closed++; };
  await CR.readCover({ send: S.send, attach: S.attach, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: Date.now() + 5000, worlds, close });
  await CR.readCover({ send: S.send, attach: S.attach, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: Date.now() + 5000, worlds, close });
  const made = S.calls.filter((c) => c.m === 'Page.createIsolatedWorld').length;
  const ways = [];
  await CR.readCover({ send: S.send, topFrameId: TOP, selector: '.x', deadline: Date.now() + 5000, close: async () => ways.push('early: a selector of two') }).catch(() => ways.push('threw'));
  await CR.readCover({ send: async () => { throw new Error('the socket dropped'); }, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: Date.now() + 5000, close: async () => ways.push('a throw') }).catch(() => ways.push('threw'));
  await CR.readCover({ send: S.send, topFrameId: TOP, entry: { backendNodeId: 50, frameId: TOP }, deadline: 0, close: async () => ways.push('past the bound') }).catch(() => ways.push('threw'));
  ok(made === 1 && closed === 2 && J(ways) === J(['early: a selector of two', 'a throw', 'past the bound']), `④ r8201 (4) + (7): two presses on one page make ONE isolated world (${made}); the read's session is closed on every way out — a read that judged, an early answer, a throw, the bound`, { made, closed, ways });
}

console.log('— ④b r8527: THE READ\'s OWN ASK LEDGER (row 2375: two scenes ended on the bound — the hub names the ask that did not come back)');
{
  const { EventEmitter } = require('node:events');
  class StandWS extends EventEmitter { constructor() { super(); this.sent = []; } send(d) { this.sent.push(String(d)); } }
  let clock = 1000;
  const L = CR.askLedger(StandWS, 'TAB1', { now: () => clock });
  const s1 = new L.WS('ws://stand-in', {});
  const say = (ws, m) => ws.send(JSON.stringify(m)), answer = (ws, m, ms) => { clock += ms; ws.emit('message', Buffer.from(JSON.stringify(m))); };
  say(s1, { id: 1, method: 'Target.attachToTarget', params: { targetId: 'TAB1', flatten: true } }); answer(s1, { id: 1, result: { sessionId: 'S1' } }, 3);
  say(s1, { id: 2, method: 'Target.attachToTarget', params: { targetId: 'FRAME1', flatten: true } }); answer(s1, { id: 2, result: { sessionId: 'S2' } }, 2);
  say(s1, { id: 3, method: 'Page.getLayoutMetrics', params: {}, sessionId: 'S1' }); answer(s1, { id: 3, result: { big: 'x'.repeat(2 * 1024 * 1024) } }, 4); // a big answer: read by its head
  say(s1, { id: 4, method: 'Accessibility.queryAXTree', params: { role: 'button' }, sessionId: 'S2' }); clock += 590;
  s1.emit('message', JSON.stringify({ method: 'Page.frameNavigated', params: {} })); // an event: no ask of ours
  s1.emit('message', '{"result":{},"id":4}'); // not in the protocol's own head: NOT read (the ask stays unanswered; the text says so)
  const s2 = new L.WS('ws://stand-in', {}); // a second socket (the read's own after the ref's resolution): its ids are its own
  say(s2, { id: 1, method: 'Target.attachToTarget', params: { targetId: 'TAB1', flatten: true } }); answer(s2, { id: 1, error: { message: 'gone' } }, 0);
  const want = '1:Target.attachToTarget→tab on browser 3 ms · 1:Target.attachToTarget→frame on browser 2 ms · 1:Page.getLayoutMetrics on tab 4 ms · 1:Accessibility.queryAXTree on frame NO ANSWER (out 590 ms) · 2:Target.attachToTarget→tab on browser 0 ms (error) · 1 frame(s) not in the protocol\'s own head, unread';
  const passed = s1.sent.length === 4 && JSON.parse(s1.sent[3]).method === 'Accessibility.queryAXTree' && JSON.parse(s1.sent[3]).params.role === 'button';
  ok(L.text() === want && passed, '④b r8527: the ledger writes every ask — its socket, its method, where it went (the browser; the tab or a frame by the attach that named the session) and its answer\'s time — and names the ask left unanswered; the bytes sent pass untouched', { got: L.text(), passed });
  const none = CR.askLedger(null, 'TAB1');
  // r8535 (1): the ledger reads NO MORE THAN A FRAME's ID — it parses nothing on the hub's loop (a frame's head and its own asks' tail only)
  const crsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-cover-read.js'), 'utf8');
  const ledgerSrc = crsrc.slice(crsrc.indexOf('function askLedger('), crsrc.indexOf('\n}\n', crsrc.indexOf('function askLedger(')));
  ok(ledgerSrc.length > 0 && !/JSON\.parse|JSON\.stringify/.test(ledgerSrc) && /toString\('latin1', 0, n\)/.test(ledgerSrc), '④b r8535 (1): the ledger parses no frame (no JSON.parse in it): an answer is read by its head\'s id only, a big one included', { n: ledgerSrc.length });
  const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const coverBody = dsrc.slice(dsrc.indexOf('  async function coverAt('), dsrc.indexOf('\n  }\n', dsrc.indexOf('  async function coverAt(')));
  ok(none.WS === null && none.text() === '' && (coverBody.match(/WebSocketImpl: ledger\.WS,/g) || []).length === 2 && coverBody.indexOf("the read's asks — ") > 0 && coverBody.indexOf("the read's asks — ") < coverBody.indexOf(' — read in ${rec.ms} ms'),
    '④b …and coverAt hands the ledger\'s socket to BOTH of the read\'s short sockets (the ref\'s resolution and the read), and says the asks of a read that could not judge BEFORE its read line (the box suite takes the last line as the read)', { n: (coverBody.match(/WebSocketImpl: ledger\.WS,/g) || []).length });
}

console.log('— ④c r8576: THE FALLBACK BY A PLACED HANG — another site\'s frame holds its ask past the bound ⇒ «not judged (bound)», the hub\'s asks line names that ask and where it went, the press is not refused');
{
  const http = require('node:http');
  const { WebSocketServer } = require('ws');
  const D = require('../src/server/browser-dialogs.js');
  const PID = 'bp-a00008b1', BK = 'bk-00008b15', tgt = { profileId: PID, browserKey: BK };
  // THE STAND-IN BROWSER on the loopback: the tab T1 holds a frame of ANOTHER SITE (F1, a process of its own: not in the tab's frame tree,
  // a target whose parent is T1) under the top page's dialog. THE PLACED HANG: the frame's AX query answers only after HOLD_MS (row 2375:
  // oopUnder and scrollFrameOop ran to the bound); every other ask answers at once, in the real shapes
  const HOLD_MS = 600;
  const standIn = () => {
    const sessions = new Map(), timers = new Set(); let n = 0;
    const wss = new WebSocketServer({ noServer: true });
    const srv = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
    srv.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws)));
    wss.on('connection', (ws) => ws.on('message', (d) => {
      const m = JSON.parse(String(d)), p = m.params || {}, tid = m.sessionId ? sessions.get(m.sessionId) || '' : '';
      const reply = (o) => { if (ws.readyState === 1) ws.send(JSON.stringify({ id: m.id, ...o, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); };
      switch (m.method) {
        case 'Target.getTargets': return reply({ result: { targetInfos: [{ targetId: 'T1', type: 'page', url: 'https://top.example/', title: 'top', attached: false }, { targetId: 'F1', type: 'iframe', parentFrameId: 'T1', url: 'https://idp.example.net/f', title: '', attached: false }] } });
        case 'Target.attachToTarget': { const sid = `S-${p.targetId}-${++n}`; sessions.set(sid, String(p.targetId)); return reply({ result: { sessionId: sid } }); }
        case 'Page.getFrameTree': return reply({ result: { frameTree: { frame: { id: tid, loaderId: 'L-' + tid, url: tid === 'F1' ? 'https://idp.example.net/f' : 'https://top.example/' } } } });
        case 'Page.createIsolatedWorld': return reply({ result: { executionContextId: tid === 'F1' ? 9 : 5 } });
        case 'Runtime.evaluate': return reply({ result: { result: { type: 'object', objectId: 'doc-' + tid } } });
        case 'Accessibility.queryAXTree': {
          if (tid !== 'F1') return reply({ result: { nodes: [] } });
          const tm = setTimeout(() => { timers.delete(tm); reply({ result: { nodes: [{ backendDOMNodeId: 77, role: { value: 'button' }, name: { value: 'Target' } }] } }); }, HOLD_MS);
          timers.add(tm); return undefined;
        }
        case 'Page.getLayoutMetrics': return reply({ result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800, pageX: 0, pageY: 0 }, cssVisualViewport: { scale: 1, offsetX: 0, offsetY: 0 } } });
        case 'DOM.resolveNode': return reply({ result: { object: { objectId: 'o-' + p.backendNodeId } } });
        case 'Runtime.callFunctionOn': return reply({ result: { result: { value: p.functionDeclaration === CR.RECT_FN ? { x: 100, y: 100, w: 120, h: 50, vw: 400, vh: 300 } : p.functionDeclaration === CV.COVER_WALK_FN ? { inside: false, label: false, dialog: true, owner: true } : null } } });
        case 'DOM.getFrameOwner': return reply({ result: { backendNodeId: 60 } });
        case 'DOM.getBoxModel': return reply({ result: { model: { content: [45, 61, 445, 61, 445, 361, 45, 361] } } });
        case 'DOM.getNodeForLocation': return reply({ result: { backendNodeId: 70, frameId: 'T1' } });   // the top page's own dialog over the frame
        case 'DOM.describeNode': return reply({ result: { node: { nodeName: 'DIV', backendNodeId: p.backendNodeId } } });
        default: return reply({ result: {} });
      }
    }));
    return {
      async listen() { await new Promise((r) => srv.listen(0, '127.0.0.1', r)); this.url = `ws://127.0.0.1:${srv.address().port}/devtools/browser/stand-in`; return this; },
      async close() { for (const tm of timers) clearTimeout(tm); for (const c of wss.clients) c.terminate(); await new Promise((r) => srv.close(() => r())); },
    };
  };
  // the REAL watch, the REAL read and its two short sockets over the stand-in; a press by the snapshot's ref, its bound 200 ms
  const press = async (Dm) => {
    const ch = await standIn().listen();
    const lines = [];
    const dl = Dm.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: ch.url }) }, log: { warn() { }, error() { }, log: (x) => lines.push(String(x)) } });
    try {
      const armed = await dl.arm(PID);
      dl.noteActiveTab(tgt, 'T1');
      const noted = await dl.noteSnapshot(tgt, { parsedRefs: [{ ref: 'e1', role: 'button', name: 'Target', nth: 0 }] });
      const rec = await dl.coverAt(tgt, { argv: ['click', '@e1'], boundMs: 200 });
      const cov = lines.filter((l) => l.startsWith('[browser-cover]'));
      return { armed: !!(armed && armed.ok), pending: !!(noted && noted.pending), rec, asks: cov.find((l) => l.includes("the read's asks — ")) || null, read: cov.filter((l) => / — read in \d+ ms/.test(l)).pop() || null };
    } finally { dl.shutdown(); await ch.close(); }
  };
  const real = await press(D);
  // RED: a copy of the read that OUTWAITS its bound (twenty times it) — the frame replies, and the hang is read as «covered»
  const dsrcH = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const DH = mutantCopies('browser-cover-hang', REPO).load('src/server/browser-dialogs.js', anchored(dsrcH, '  async function coverAt(t, { argv = [], boundMs = coverReadMs } = {}) {', '  async function coverAt(t, { argv = [], boundMs: askedMs = coverReadMs } = {}) { const boundMs = askedMs * 20;', 'a read that outwaits its bound'), 'read-outwaits-bound');
  const red = await press(DH);
  ok(real.armed && real.pending && !!real.rec && real.rec.state === 'not_judged' && real.rec.why === 'bound' && /\d+:Accessibility\.queryAXTree on frame NO ANSWER \(out \d+ ms\)/.test(String(real.asks)) && /: not_judged \(bound\) — read in \d+ ms \(the tab by the hub's own record\)$/.test(String(real.read))
    && red.armed && !!red.rec && red.rec.state === 'covered' && red.rec.role === 'dialog',
    '④c r8576 (2): another site\'s frame holds its AX query past the read\'s bound ⇒ «not judged (bound)» (the press is NOT refused: the driver runs as today), and the hub\'s asks line names the ask that did not come back and where it went («Accessibility.queryAXTree on frame NO ANSWER»). RED: a read that outwaits its bound reads the hang as «covered» (the frame replied late; the press would wait, then be refused)',
    { real: { rec: real.rec, asks: real.asks, read: real.read }, red: { rec: red.rec } });
  ok(CV.stepWord({ state: 'not_judged', why: 'bound' }) === 'Not judged in time whether the target was covered' && CV.stepWord({ state: 'not_judged', why: 'unresolved' }) === 'Not judged whether the target was covered',
    '④c r8576 (4): the step says a read that did not end inside its bound in its own words («Not judged in time …»), apart from any other doubt');
}

console.log('— ⑤ THE FAST TWIN of the box matrix (r8212 (c)): the generated scenes over stand-ins, the expected column COPIED from the box row');
{
  const { coverScenes } = await import('./fixtures/cover-matrix.mjs');
  const TRUTH_FILE = path.join(REPO, 'scripts/fixtures/cover-matrix-truth.json'); // the box row's «⑩m TRUTH» line, copied (scene → the unguarded outcome, the hub's word, the browser's hit)
  const truth = fs.existsSync(TRUTH_FILE) ? JSON.parse(fs.readFileSync(TRUTH_FILE, 'utf8')) : null;
  const walk = vm.runInNewContext('(' + CV.COVER_WALK_FN + ')', { Array, String });
  // a stand-in of a scene's tree, built as test-browser-x-picture's page builds it (ids as the page's), slots answered only by OPEN roots
  const model = (sc) => {
    const doc = { at: null, elementFromPoint() { return this.at; } }, ids = new Map();
    const E = (name, parent, id = null, attrs = {}) => { const n = { nodeType: 1, localName: name, parentNode: parent, ownerDocument: doc, getAttribute: (k) => (k === 'id' ? id : (attrs[k] ?? null)), labels: null }; if (id) ids.set(id, n); return n; };
    const T = (parent, slot = null) => ({ nodeType: 3, parentNode: parent, assignedSlot: slot });
    const html = E('html', null, 'html'), body = E('body', html, 'body'), wrap = E('div', body, 'wrap'), lb = sc.deco === 'label' ? E('label', wrap, 'lb') : null, at = lb || wrap;
    let t, root = null;
    if (sc.tree === 'light') { t = E('button', at, 't'); if (lb) t.labels = [lb]; }
    else {
      const open = sc.tree !== 'closed', nested = sc.tree === 'nested' || sc.words === 'twoSlots';
      const outer = nested ? E('x-wrap', at, 'xw') : null, rw = outer ? { nodeType: 11, parentNode: null, host: outer } : null;
      const xb = E('x-btn', rw || at, 'xb'); root = { nodeType: 11, parentNode: null, host: xb, at: null, elementFromPoint() { return this.at; } };
      const box = E('div', root, 'box'); t = E('button', box, 't'); t.getRootNode = () => root; if (sc.cover === 'inRoot') E('div', box, 'rc');
      if (sc.words !== 'text') {
        const sl = E('slot', t, 'sl'), sw = nested ? E('slot', xb, 'sw') : null; if (sw) sw.assignedSlot = open ? sl : null;
        const host = outer || xb, into = open ? (sw || sl) : null;
        if (sc.words === 'slotEl') { const lw = E('span', host, 'lw'); lw.assignedSlot = into; T(lw); } else ids.set('#text@' + (outer ? 'xw' : 'xb'), T(host, into));
      }
    }
    if (sc.deco === 'childIcon') E('i', t, 'ic');
    if (sc.deco === 'pseudoChild') E('span', t, 'pc');
    if (sc.cover === 'sibling' || sc.cover === 'fixed') E('div', body, 'cov', sc.cover === 'fixed' ? { role: 'dialog', 'aria-modal': 'true' } : {});
    return { doc, ids, t, root };
  };
  if (!truth) {
    console.log(`  · ⑤ the expected column waits for the box row's «⑩m TRUTH» line (scripts/fixtures/cover-matrix-truth.json not yet copied) — ${coverScenes().length} scenes generated; judged once copied`);
  } else {
    const rows5 = [];
    for (const sc of coverScenes()) {
      const tr = truth.find((x) => x.name === sc.name); if (!tr || !tr.hit) { rows5.push({ n: sc.name, why: 'no truth row' }); continue; }
      const M = model(sc), h = tr.hit;
      const node = h.id ? M.ids.get(h.id) : h.text ? M.ids.get('#text@' + h.parent) || (M.ids.get(h.parent) ? { nodeType: 3, parentNode: M.ids.get(h.parent) } : null) : null;
      const pseudo = !!h.pseudo, owner = pseudo ? M.ids.get(h.owner) : null;
      if (pseudo) { M.doc.at = owner; if (M.root) M.root.at = owner; }
      const wv = walk.call(M.t, pseudo ? null : node, 5, 5, pseudo);
      const v = CV.coverVerdict({ resolved: true, placed: true, inView: true, targetFrame: 'top', hit: { kind: 'same_frame', pseudo, ...wv, pseudoCoversTarget: pseudo && h.owner === 'body' && sc.cover === 'backdrop' } });
      rows5.push({ n: sc.name, onTarget: tr.onTarget, box: tr.hub, twin: v.state === 'covered' ? `covered:${v.role}` : v.state === 'not_judged' ? `not_judged:${v.why}` : v.state });
    }
    const judged = rows5.filter((r) => r.twin), lawBroken = judged.filter((r) => r.onTarget && /^covered/.test(r.twin)), differs = judged.filter((r) => String(r.box || '').split(':')[0] !== r.twin.split(':')[0]);
    ok(judged.length === coverScenes().length && lawBroken.length === 0 && differs.length === 0, `⑤ the twin over the ${judged.length} generated scenes: the rule refuses none whose unguarded press landed on the target, and gives the box row's own word on each`, { lawBroken, differs, unjudged: rows5.filter((r) => !r.twin) });
  }
}

console.log('— ⑥ B-8b15 stage 1 (主开发 r9026 / r9031 / r9050 / r9092 / r9094): every short socket of the product on a tab ends at the watch\'s ONE door, its end told on EVERY road; the cover read keeps its own bounded socket; THE BELT reads the verb\'s own tab');
{
  const http = require('node:http');
  const crypto = require('node:crypto');
  const WS = require('ws');
  const D = require('../src/server/browser-dialogs.js');
  const LF = require('../src/server/browser-login-fill.js');
  const PS = require('../src/browser-passkey-store.js');
  const PID = 'bp-a0008b16', BK = 'bk-00008b16', BK2 = 'bk-00008b26', tgt = { profileId: PID, browserKey: BK }, tgt2 = { profileId: PID, browserKey: BK2 };
  const NOT_ENABLED = 'The Virtual Authenticator Environment has not been enabled for this session';
  // THE STAND-IN: a tab's WebAuthn environment goes when ANY session of it goes — an explicit detach drops it at once (the browser answers
  // after); a socket that ends drops it `lateDropMs` later (the browser lets go after we saw it close: r9092 (6)'s deterministic red)
  const standIn = ({ holdAx = 0, bigAttr = 0, lateDropMs = 0, silent = [], tabs = ['T1'], detachRefuse = false, attachLateMs = 0, noDrop = false /* stage 2: a browser that keeps the authenticator */, axName = 'Go' } = {}) => {
    const sessions = new Map(), env = new Set(), auths = new Map(), log = []; let n = 0, sockets = 0;
    const drop = (tid, why) => { if (noDrop || !env.delete(tid)) return; for (const [a, t] of [...auths]) if (t === tid) auths.delete(a); log.push({ dropped: tid, why }); };
    const wss = new WS.WebSocketServer({ noServer: true, maxPayload: 64 * 1024 * 1024 });
    const srv = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
    srv.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws)));
    wss.on('connection', (ws) => {
      const k = ++sockets, mine = new Set();
      ws.on('close', () => { for (const sid of mine) { const t = sessions.get(sid); sessions.delete(sid); if (t) { if (lateDropMs) setTimeout(() => drop(t, `socket ${k} closed (late)`), lateDropMs); else drop(t, `socket ${k} closed`); } } });
      ws.on('message', (d) => {
        const m = JSON.parse(String(d)), p = m.params || {}, tid = m.sessionId ? sessions.get(m.sessionId) || '' : '';
        log.push({ k, method: m.method, sid: m.sessionId || null, tid });
        const reply = (o) => { if (ws.readyState === 1) ws.send(JSON.stringify({ id: m.id, ...o, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); };
        switch (m.method) {
          case 'Target.getTargets': return reply({ result: { targetInfos: tabs.map((t) => ({ targetId: t, type: 'page', url: 'https://top.example/' + t, title: t, attached: false })) } });
          case 'Target.attachToTarget': { const sid = `S-${p.targetId}-${++n}`; const go = () => { sessions.set(sid, String(p.targetId)); mine.add(sid); reply({ result: { sessionId: sid } }); }; if (attachLateMs) { setTimeout(go, attachLateMs); return undefined; } return go(); }
          case 'Target.detachFromTarget': { const sid = String(p.sessionId || ''), t = sessions.get(sid); if (detachRefuse) return reply({ error: { message: 'No session with given id' } }); sessions.delete(sid); mine.delete(sid); if (t) drop(t, 'detach'); return reply({ result: {} }); }
          case 'WebAuthn.enable': if (tid) env.add(tid); return reply({ result: {} });
          case 'WebAuthn.addVirtualAuthenticator': { if (!env.has(tid)) return reply({ error: { message: NOT_ENABLED } }); const a = `AUTH-${++n}`; auths.set(a, tid); return reply({ result: { authenticatorId: a } }); }
          case 'WebAuthn.removeVirtualAuthenticator': auths.delete(p.authenticatorId); return reply({ result: {} });
          case 'WebAuthn.getCredentials': if (silent.includes(tid)) return undefined; return !env.has(tid) ? reply({ error: { message: NOT_ENABLED } }) : auths.has(p.authenticatorId) ? reply({ result: { credentials: [] } }) : reply({ error: { message: 'Could not find a Virtual Authenticator matching the ID' } });
          case 'Page.getFrameTree': return reply({ result: { frameTree: { frame: { id: tid, loaderId: 'L-' + tid, url: 'https://top.example/' } } } });
          case 'Page.createIsolatedWorld': return reply({ result: { executionContextId: 5 } });
          case 'Runtime.evaluate': return reply({ result: { result: { type: 'object', objectId: 'doc-' + tid } } });
          case 'Accessibility.queryAXTree': { const ans = () => reply({ result: { nodes: [{ backendDOMNodeId: 77, role: { value: 'button' }, name: { value: axName } }] } }); if (holdAx) { setTimeout(ans, holdAx); return undefined; } return ans(); }
          case 'Page.getLayoutMetrics': return reply({ result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800, pageX: 0, pageY: 0 }, cssVisualViewport: { scale: 1, offsetX: 0, offsetY: 0 } } });
          case 'DOM.resolveNode': return reply({ result: { object: { objectId: 'o-' + p.backendNodeId } } });
          case 'Runtime.callFunctionOn': return reply({ result: { result: { value: p.functionDeclaration === CR.RECT_FN ? { x: 100, y: 100, w: 120, h: 50, vw: 400, vh: 300 } : p.functionDeclaration === CV.COVER_WALK_FN ? { inside: true, label: false, dialog: false, owner: false } : null } } });
          case 'DOM.getNodeForLocation': return reply({ result: { backendNodeId: 78, frameId: tid } });
          case 'DOM.describeNode': return reply({ result: { node: { nodeName: 'DIV', backendNodeId: p.backendNodeId, attributes: bigAttr && p.backendNodeId === 78 ? ['style', 'background:url(data:image/png;base64,' + 'A'.repeat(bigAttr) + ')'] : [] } } });
          default: return reply({ result: {} });
        }
      });
    });
    return {
      log, sockets: () => sockets, known: (a) => !!a && auths.has(a), pairs: () => log.filter((x) => x.method === 'WebAuthn.addVirtualAuthenticator').length,
      async listen() { await new Promise((r) => srv.listen(0, '127.0.0.1', r)); this.url = `ws://127.0.0.1:${srv.address().port}/devtools/browser/stand-in`; return this; },
      async close() { for (const c of wss.clients) c.terminate(); await new Promise((r) => srv.close(() => r())); },
    };
  };
  const secondSession = (url) => new Promise((resolve) => {
    const c = new WS(url); let id = 0; const asks = new Map();
    const ask = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; asks.set(i, r); c.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
    c.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id && asks.has(m.id)) { asks.get(m.id)(m); asks.delete(m.id); } });
    c.on('open', async () => { const a = await ask('Target.attachToTarget', { targetId: 'T1', flatten: true }); const sid = a.result.sessionId; await ask('DOM.enable', {}, sid); await ask('Target.detachFromTarget', { sessionId: sid }); c.close(); c.on('close', () => resolve(true)); });
  });
  const sleep6 = (ms) => new Promise((r) => setTimeout(r, ms));
  const until6 = async (f, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep6(5); } return f(); };
  const passkeys = () => { let file = null; return { read: () => file, write: (o) => { file = JSON.parse(JSON.stringify(o)); }, cipher: PS.cipherOf(crypto, crypto.randomBytes(32)) }; };
  const authOf = (dl, tid = 'T1') => { const w = dl._watches.get(PID); const e = w && w.targets.get(tid); return e && e.pk ? e.pk.auth || null : null; };
  // the belt's ONE read-back bound, handed to the watch: the belt leg's bound is half of it (a verb that waited for the
  // other conversation's silent tab would take the whole of it, as its RED does)
  const BELT_MS = 600;
  const world6 = async (Dm, opts = {}, { tabsOf = null } = {}) => {
    const ch = await standIn(opts).listen(); const lines = [];
    const dl = Dm.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: ch.url }) }, log: { warn: (x) => lines.push(String(x)), error() { }, log: (x) => lines.push(String(x)) }, passkeys: passkeys(), beltReadMs: BELT_MS, ...(tabsOf ? { tabsOf } : {}) });
    await dl.arm(PID); await until6(() => (opts.tabs || ['T1']).every((t) => ch.known(authOf(dl, t))));
    return { ch, dl, lines, done: async () => { dl.shutdown(); await ch.close(); } };
  };
  // A PRESS BY A REF: the ref's resolution's short socket, then the cover read's own — each ends at the door before the press returns
  const press = async (Dm, opts = {}, { boundMs = 2000, refName = 'Go' } = {}) => {
    const X = await world6(Dm, opts);
    try {
      const a0 = authOf(X.dl), s0 = X.ch.sockets(), w0 = X.dl._watches.get(PID).ws;
      X.dl.noteActiveTab(tgt, 'T1');
      await X.dl.noteSnapshot(tgt, { parsedRefs: [{ ref: 'e1', role: 'button', name: refName, nth: 0 }] });
      const rec = await X.dl.coverAt(tgt, { argv: ['click', '@e1'], boundMs });
      const aRet = authOf(X.dl), atReturn = X.ch.known(aRet);
      await sleep6(600);   // r9050 (1): a drop that lands late shows here
      const late = X.ch.known(authOf(X.dl));
      const w1 = X.dl._watches.get(PID);
      return { a0, rec, sockets: X.ch.sockets() - s0, atReturn, late, repaired: !!aRet && aRet !== a0, watchSame: !!w1 && w1.ws === w0 && w1.state === 'open',
        saidResolve: X.lines.filter((l) => / the passkey authenticator of tab T1 was gone after a ref's resolution — paired again/.test(l)).length,
        saidRead: X.lines.filter((l) => / the passkey authenticator of tab T1 was gone after a cover read — paired again/.test(l)).length };
    } finally { await X.done(); }
  };
  // row B-f72e (主开发 r10331 (4)): THE SPEC CHECK IS THE FILL ROAD's — a click on an UNNAMED ref (an icon button with no name) keeps the
  // cover verdict the release gave it; RED: a lookup that checks the spec on every road (as 5113a95be did) leaves it unresolved, not judged.
  // On the train both presses ride beside the three of stage 2 (each its own stand-in and watch), so the leg costs the fast tier no time.
  const LFP = path.join(REPO, 'src/server/browser-login-fill.js'), LFT = fs.readFileSync(LFP, 'utf8'), DP = path.join(REPO, 'src/server/browser-dialogs.js'), DT = fs.readFileSync(DP, 'utf8');
  const compileF = (abs, src) => { const Mm = require('module'); const m = new Mm(abs, null); m.filename = abs; m.paths = Mm._nodeModulePaths(path.dirname(abs)); m._compile(src, abs); return m.exports; };
  const SPEC_DEFAULT = '  confirmSpec = false,', LF_REQ = "require('./browser-login-fill.js')";
  const formedF = LFT.split(SPEC_DEFAULT).length === 2 && DT.split(LF_REQ).length >= 2;
  let r, big, hardLate, un, unR = null;
  try {
    let DR = null;
    if (formedF) {
      globalThis.__f72eEveryRoadLF = compileF(LFP, LFT.replace(SPEC_DEFAULT, '  confirmSpec = true,'));
      DR = compileF(DP, DT.split(LF_REQ).join('globalThis.__f72eEveryRoadLF'));
    }
    [r, big, hardLate, un, unR] = await Promise.all([press(D), press(D, { bigAttr: 5 * 1024 * 1024 }), press(D, { holdAx: 900, lateDropMs: 100 }, { boundMs: 300 }),
      press(D, { axName: '' }, { refName: '' }), DR ? press(DR, { axName: '' }, { refName: '' }) : null]);   // (each its own stand-in and watch: side by side, the fast tier's time)
  } finally { delete globalThis.__f72eEveryRoadLF; }
  ok(!!un.rec && un.rec.why !== 'unresolved' && un.rec.state === r.rec.state, '⑥ (row B-f72e) a click on an UNNAMED ref still gets its cover verdict — the fill road\'s spec check does not reach the cover read', J({ un: un.rec, named: r.rec }));
  ok(formedF && !!unR && !!unR.rec && unR.rec.why === 'unresolved', 'RED (a lookup that checks the spec on every road, as 5113a95be did): the click on the unnamed ref is not judged (unresolved) — the leg above is red on it', J(unR && unR.rec));
  ok(r.sockets === 2 && r.atReturn && r.late && r.repaired && r.saidResolve === 1 && r.saidRead === 0 && !!r.rec && r.watchSame,
    '⑥ (a) a press by a ref: the ref\'s resolution and the cover read each open their OWN short socket (N2\'s bound); each socket\'s close, SEEN, goes through the ONE door, which pairs the tab\'s authenticator again, said ONCE by the tab (r9270: the first road\'s words, the second says nothing more) — KNOWN when the press returns AND 600 ms later', J(r));
  ok(!!big.rec && big.rec.state === 'not_judged' && big.rec.why === 'too_large' && big.watchSame && big.atReturn && big.late,
    '⑥ (r9092\'s must) a press whose covering node carries a 5 MiB attribute: the cover read\'s own socket refuses it by its bound\'s name («not judged: too_large»), the watch\'s socket untouched — and the tab\'s authenticator KNOWN when the press returns', J(big));
  ok(!!hardLate.rec && hardLate.rec.state === 'not_judged' && hardLate.atReturn && hardLate.late,
    '⑥ (r9092 (6)) a resolution that ENDS HARD (its AX answer held past the bound) on a browser that lets go 100 ms AFTER the close: the door\'s first read finds the authenticator, its late read finds it gone and pairs it again — KNOWN at the press\'s return AND 600 ms later', J(hardLate));
  // THE BELT (r9094): the verb's OWN tab — two conversations on one profile, the other's tab silent: this verb never waits for it
  const belt = async (Dm) => {
    const X = await world6(Dm, { tabs: ['T1', 'T2'], silent: ['T2'] }, { tabsOf: ({ browserKey }) => (browserKey === BK ? ['T1'] : browserKey === BK2 ? ['T2'] : []) });
    try {
      await secondSession(X.ch.url);   // the box's step: the stand-in's own session takes T1's authenticator
      const lost = !X.ch.known(authOf(X.dl));
      const t1 = performance.now(); await X.dl.arm(PID, { target: tgt }); const ms = performance.now() - t1;
      const back = X.ch.known(authOf(X.dl));
      const t2 = performance.now(); await X.dl.arm(PID, { target: tgt }); const msKept = performance.now() - t2;
      return { lost, back, ms, msKept, said: X.lines.filter((l) => / the passkey authenticator of tab T1 was gone before a verb — paired again/.test(l)).length };
    } finally { await X.done(); }
  };
  const b = await belt(D);
  ok(b.lost && b.back && b.said === 1 && b.ms < BELT_MS / 2 && b.msKept < BELT_MS / 2,
    `⑥ (b) THE BELT reads the VERB's OWN tab (r9094): a second session took T1's authenticator; this conversation's verb arms it back BEFORE it runs, said once — and never waits for the OTHER conversation's silent tab (T2). Its cost over the stand-in: ${b.ms.toFixed(1)} ms for an arm that paired again, ${b.msKept.toFixed(1)} ms for an arm that read back one live authenticator`, J(b));
  // EVERY END OF A SHORT SOCKET IS TOLD, ONCE, and HARD when it was (r9092 (3)) — the helper itself over the stand-in
  const endOf = async (opts, { timeoutMs = 2000 } = {}) => {
    const ch = await standIn(opts).listen(); const told = [];
    try {
      const sess = await LF.openShortCdpSession({ wsUrl: ch.url, targetId: 'T1', timeoutMs, onClosed: (x) => told.push(x) });
      if (sess && sess.ok) await sess.close();
      await until6(() => told.length >= 1, LF.SHORT_CLOSE_WAIT_MS + 500); await sleep6(60);
      return { ok: !!(sess && sess.ok), told };
    } finally { await ch.close(); }
  };
  const ends = { clean: await endOf({}), refused: await endOf({ detachRefuse: true }), deadline: await endOf({ attachLateMs: 400 }, { timeoutMs: 200 }), attachLate: await endOf({ attachLateMs: 1700 }, { timeoutMs: 4000 }) };
  ok(ends.clean.ok && ends.clean.told.length === 1 && ends.clean.told[0].seen === true && ends.clean.told[0].hard === false
    && ends.refused.ok && ends.refused.told.length === 1 && ends.refused.told[0].hard === true
    && !ends.deadline.ok && ends.deadline.told.length === 1 && ends.deadline.told[0].hard === true
    && !ends.attachLate.ok && ends.attachLate.told.length === 1 && ends.attachLate.told[0].hard === true,
    '⑥ (r9092 (3)) every end of a short socket is told ONCE, hard when it was: a clean close after answered detaches (not hard); a refused detach (hard); the deadline firing while the attach is out (hard); an attach answered late (hard)', J(ends));
  // REDS
  const dsrc6 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const onWatch = anchored(dsrc6, "    const sess = await LF().openShortCdpSession({ wsUrl: w.url || '', WebSocketImpl: ledger.WS, targetId: e.targetId, maxPayloadBytes: axMaxPayloadBytes, timeoutMs: left, onClosed: cEnd.tell }).catch(() => null);",
    "    const sess = { ok: true, send: (m, p) => call(w, m, p, e.sid, left), attachTarget: async () => null, close: async () => { cEnd.tell({ seen: true, hard: false }); }, isTimedOut: () => false, isTooLarge: () => false };", 'the cover read on the watch\'s session');
  const noLate = anchored(dsrc6, "    if (rb !== 'lost' && hard) {", "    if (false) {", 'the door without its late read');
  const [redBig, redLate] = await Promise.all([press(mutantCopies('b8b15-read-on-watch', REPO).load('src/server/browser-dialogs.js', onWatch), { bigAttr: 5 * 1024 * 1024 }), press(mutantCopies('b8b15-no-late', REPO).load('src/server/browser-dialogs.js', noLate), { holdAx: 900, lateDropMs: 100 }, { boundMs: 300 })]);
  ok(!!redBig.rec && redBig.rec.why !== 'too_large', '⑥ RED (r9092\'s must) «the cover read on the watch\'s session»: the 5 MiB attribute rides the watch\'s own socket — no bound refuses it by name', J({ rec: redBig.rec, watchSame: redBig.watchSame }));
  ok(!(redLate.atReturn && redLate.late), '⑥ RED (r9092 (6)) «no late read»: the same hard end on a browser that lets go 100 ms after the close — the tab\'s authenticator is GONE', J(redLate));
  const wholeProfile = anchored(dsrc6, "    const tid = rememberedTabOf(target), scope = scopeFor(target);\n    const tabs = (tid ? [w.targets.get(tid)] : [...w.targets.values()].filter((x) => inScope(scope, x.targetId))).filter((e) => e && e.sid && e.pk && e.pk.auth);",
    "    const tabs = [...w.targets.values()].filter((e) => e && e.sid && e.pk && e.pk.auth);", 'the belt over the whole profile');
  const redBelt = await belt(mutantCopies('b8b15-belt-profile', REPO).load('src/server/browser-dialogs.js', wholeProfile));
  ok(redBelt.ms >= 500, `⑥ RED (r9094) «the arm with the profile alone»: the belt reads every tab of the profile — this verb waits ${redBelt.ms.toFixed(0)} ms for the other conversation's silent tab`, J(redBelt));
  // B-8b15 stage 2 (the stage-1 cure round's points, 主开发 r9176): the two reds the standing road took with it, replaced
  const noCoverDoor = anchored(dsrc6, "    await tabLetGo(pid, e.targetId, 'a cover read', { hard: !!(await cEnd.wait()).hard });\n", '    await cEnd.wait();\n', 'no door after the cover read');
  const noBelt = anchored(dsrc6, "    if (by === 'agent' && !rearm && w.state === 'open') await pkBelt(w, target);", '    if (false) await pkBelt(w, target);', 'no belt in the arm');
  const [redNoDoor, redNoBelt] = await Promise.all([press(mutantCopies('b8b15-no-cover-door', REPO).load('src/server/browser-dialogs.js', noCoverDoor)), belt(mutantCopies('b8b15-no-belt', REPO).load('src/server/browser-dialogs.js', noBelt))]);
  ok(!redNoDoor.atReturn, '⑥ RED (the round, r9176) «no door after the cover read»: the cover read\'s own short socket drops the authenticator and nothing brings it back — GONE when the press returns', J({ atReturn: redNoDoor.atReturn, saidRead: redNoDoor.saidRead }));
  ok(!redNoBelt.back, '⑥ RED (the round, r9176) «no belt in the arm»: the authenticator a second session took is NOT back before the verb', J(redNoBelt));
  // (r9092 (1), its leg — the round's point): THE DOOR READS FIRST, OUTSIDE THE DRAIN. A sign-in's drain is in flight on the tab (held
  // here); a press whose sockets took nothing (a browser that keeps the authenticator) returns WITHOUT waiting for it. RED: a copy whose
  // door waits for the drain before its read. The red's wait is the cure's own time, three times over (a control measured in the run)
  const outside = async (Dm, waitMs) => {
    const X = await world6(Dm, { noDrop: true });
    try {
      const e = X.dl._watches.get(PID).targets.get('T1'); let free = null;
      e.pk.draining = new Promise((r) => { free = r; });   // a sign-in's set-up in flight on this tab
      X.dl.noteActiveTab(tgt, 'T1');
      await X.dl.noteSnapshot(tgt, { parsedRefs: [{ ref: 'e1', role: 'button', name: 'Go', nth: 0 }] });
      const t0 = performance.now(); let doneAt = null;
      const p = X.dl.coverAt(tgt, { argv: ['click', '@e1'], boundMs: 2000 }).then(() => { doneAt = performance.now(); });
      const returned = !!(await until6(() => doneAt !== null, waitMs));
      free(); e.pk.draining = null; await p;
      return { returned, ms: returned ? doneAt - t0 : null };
    } finally { await X.done(); }
  };
  const inDrain = anchored(dsrc6, '    let rb = await pkReadBack(w, e);\n', '    let rb = await pkDrained(w, e).then(() => pkReadBack(w, e));\n', 'the door that waits for the drain first');
  const od = await outside(D, 3000);
  const odRed = await outside(mutantCopies('b8b15-door-in-drain', REPO).load('src/server/browser-dialogs.js', inDrain), Math.max(od.ms || 0, 50) * 3);
  ok(od.returned && !odRed.returned, `⑥ (r9092 (1), the round's leg) THE DOOR READS FIRST, OUTSIDE THE DRAIN: a press whose sockets took nothing returns while a sign-in's drain is in flight on the tab (in ${od.ms === null ? '?' : od.ms.toFixed(1)} ms); RED «the door waits for the drain first»: it is still waiting`, J({ od, odRed }));
  // the vault fill's own call ends at the same door (its text; its behaviour: test-browser-login's fill by a ref)
  const fillCall = (dsrc6.match(/const rr = await LF\(\)\.resolveSnapshotRef\(\{\n[\s\S]*?\n {8}\}\);\n[^\n]*/g) || []).filter((x) => /frameTree: iso\.frameTree/.test(x));
  ok(fillCall.length === 1 && /\n {10}onClosed: rEnd\.tell,\n {8}\}\);\n {8}await tabLetGo\(w\.profileId, e\.targetId, 'a ref\\'s resolution', \{ hard: !!\(await rEnd\.wait\(\)\)\.hard \}\);/.test(fillCall[0]),
    '⑥ the vault fill\'s ref resolution (the release\'s road) ends at the same door, its end waited for', fillCall.length);
}

console.log('— ⑦ B-8b15 stage 2 (主开发 r9047 / r9091): every page socket of the viewport (and the geo hold\'s socket) tells the watch\'s ONE door at its close — the tab\'s authenticator KNOWN again within the door\'s bound after a picture, a live view\'s end, a take-over\'s read, a navigation and the geo hold\'s end');
{
  const http = require('node:http');
  const crypto = require('node:crypto');
  const WS = require('ws');
  const D = require('../src/server/browser-dialogs.js');
  const VP = require('../src/server/browser-viewport.js');
  const GH = require('../src/server/browser-geo-hold.js');
  const PS = require('../src/browser-passkey-store.js');
  const PID = 'bp-a0008b17', TID = 'A1B2C3D4E5F60718A1B2C3D4E5F60718';
  const NOT_ENABLED = 'The Virtual Authenticator Environment has not been enabled for this session';
  // THE STAND-IN: the browser socket (flat sessions) AND the tab's own page socket (/devtools/page/<id>: an implicit session on it);
  // ANY session of the tab that goes — a detach, a browser socket holding it closing, a page socket closing — drops its environment
  const standIn = ({ refuse = [] } = {}) => {   // r9270 (3): `refuse` = methods the stand-in answers with an error (a refused place)
    const sessions = new Map(), env = new Set(), auths = new Map(), log = []; let n = 0, port = 0;
    const drop = (tid) => { if (!env.delete(tid)) return; for (const [a, t] of [...auths]) if (t === tid) auths.delete(a); log.push({ dropped: tid }); };
    const wss = new WS.WebSocketServer({ noServer: true });
    const srv = http.createServer((q, r) => {
      const page = { id: TID, type: 'page', url: 'https://top.example/', title: 'top', webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/${TID}` };
      if (q.url === '/json/list' || q.url === '/json') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify([page])); }
      if (q.url === '/json/version') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/browser/stand-in` })); }
      r.statusCode = 404; r.end();
    });
    srv.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws, req)));
    wss.on('connection', (ws, req) => {
      const pageOf = (/\/devtools\/page\/([^/?#]+)/.exec(req.url || '') || [])[1] || null, mine = new Set();
      ws.on('close', () => { if (pageOf) { log.push({ pageClosed: pageOf }); drop(pageOf); } for (const sid of mine) { const t = sessions.get(sid); sessions.delete(sid); if (t) drop(t); } });
      ws.on('message', (d) => {
        const m = JSON.parse(String(d)), p = m.params || {}, tid = m.sessionId ? sessions.get(m.sessionId) || '' : (pageOf || '');
        log.push({ method: m.method, page: !!pageOf });
        const reply = (o) => { if (ws.readyState === 1) ws.send(JSON.stringify({ id: m.id, ...o, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); };
        if (refuse.includes(m.method)) return reply({ error: { message: `refused by the stand-in (${m.method})` } });
        switch (m.method) {
          case 'Target.getTargets': return reply({ result: { targetInfos: [{ targetId: TID, type: 'page', url: 'https://top.example/', title: 'top', attached: false, browserContextId: 'CTX1' }] } });
          case 'Target.attachToTarget': { const sid = `S-${p.targetId}-${++n}`; sessions.set(sid, String(p.targetId)); mine.add(sid); return reply({ result: { sessionId: sid } }); }
          case 'Target.detachFromTarget': { const sid = String(p.sessionId || ''), t = sessions.get(sid); sessions.delete(sid); mine.delete(sid); if (t) drop(t); return reply({ result: {} }); }
          case 'WebAuthn.enable': if (tid) env.add(tid); return reply({ result: {} });
          case 'WebAuthn.addVirtualAuthenticator': { if (!env.has(tid)) return reply({ error: { message: NOT_ENABLED } }); const a = `AUTH-${++n}`; auths.set(a, tid); return reply({ result: { authenticatorId: a } }); }
          case 'WebAuthn.getCredentials': log.push({ read: tid, lost: !env.has(tid) || !auths.has(p.authenticatorId) }); return !env.has(tid) ? reply({ error: { message: NOT_ENABLED } }) : auths.has(p.authenticatorId) ? reply({ result: { credentials: [] } }) : reply({ error: { message: 'Could not find a Virtual Authenticator matching the ID' } });
          case 'Page.getLayoutMetrics': return reply({ result: { cssLayoutViewport: { clientWidth: 1280, clientHeight: 800, pageX: 0, pageY: 0 }, cssVisualViewport: { scale: 1, offsetX: 0, offsetY: 0 } } });
          case 'Page.captureScreenshot': return reply({ result: { data: 'AAAA' } });
          default: return reply({ result: {} });
        }
      });
    });
    return {
      log, known: (a) => !!a && auths.has(a), pairs: () => log.filter((x) => x.method === 'WebAuthn.addVirtualAuthenticator').length,
      async listen() { await new Promise((r) => srv.listen(0, '127.0.0.1', r)); port = srv.address().port; this.url = `ws://127.0.0.1:${port}/devtools/browser/stand-in`; this.http = `http://127.0.0.1:${port}`; return this; },
      async close() { for (const c of wss.clients) c.terminate(); await new Promise((r) => srv.close(() => r())); },
    };
  };
  const sleep7 = (ms) => new Promise((r) => setTimeout(r, ms));
  const until7 = async (f, ms = 2000) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v || Date.now() - t0 > ms) return v; await sleep7(10); } };
  const passkeys = () => { let file = null; return { read: () => file, write: (o) => { file = JSON.parse(JSON.stringify(o)); }, cipher: PS.cipherOf(crypto, crypto.randomBytes(32)) }; };
  const authOf = (dl) => { const w = dl._watches.get(PID); const e = w && w.targets.get(TID); return e && e.pk ? e.pk.auth || null : null; };
  /** the watch over a fresh stand-in → { ch, dl, lines, warns, done } */
  const world7 = async (Dm, opts = {}) => {
    const ch = await standIn(opts).listen(); const lines = [];
    const dl = Dm.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: ch.url }) }, log: { warn: (x) => lines.push(String(x)), error() { }, log: (x) => lines.push(String(x)) }, passkeys: passkeys() });
    await dl.arm(PID); await until7(() => ch.known(authOf(dl)), 3000);
    return { ch, dl, lines, done: async () => { dl.shutdown(); await ch.close(); } };
  };
  // after a road: the authenticator the watch holds is KNOWN within the door's bound (its two reads), said once by the road
  const after = async (X, road, act) => {
    const a0 = authOf(X.dl), p0 = X.ch.pairs();
    const r = await act();
    const back = await until7(() => { const a = authOf(X.dl); return a && a !== a0 && X.ch.known(a) ? a : null; }, 1500);
    return { road, ok: !!(r && (r.ok !== false)), lost: !X.ch.known(a0), back: !!back, pairs: X.ch.pairs() - p0, said: X.lines.filter((l) => l.includes(`was gone after ${road} — paired again`)).length };
  };
  const X = await world7(D);
  const rows = []; let saidRoads = -1;   // r9270: read after the world closes
  try {
    rows.push(await after(X, 'a page read', () => VP.captureTarget(X.ch.url, TID)));
    rows.push(await after(X, 'the live view', async () => { const h = await VP.watchTarget(X.ch.url, TID, { firstFrameMs: 50, pollMs: 50 }); await sleep7(30); if (h && h.close) h.close(); return h; }));
    rows.push(await after(X, 'a page read', () => VP.readViewport(X.ch.http, { targetId: TID })));
    rows.push(await after(X, 'a navigation', () => VP.navigateTarget(X.ch.url, TID, 'https://top.example/next', { holdMs: 100 })));
    const G = GH.create({ log: { log() { }, warn() { } } });
    const armed7 = await G.arm(PID, { url: X.ch.url, plan: GH.planOf({ kind: 'place', latitude: 48.85, longitude: 2.35, accuracy: 25, sites: [] }) }).catch((e) => ({ ok: false, error: String(e) }));
    rows.push({ ...(await after(X, 'the place hold\'s end', async () => { G.disarm(PID, 'the leg'); return { ok: true }; })), armed: !!(armed7 && armed7.ok) });
    G.dispose();
    saidRoads = X.lines.filter((l) => / — paired again/.test(l)).length;   // r9270 (the MUST): said ONCE by the tab, whatever the road
    // THE FOUR WORDS (r9091)
    // (1) a listener that fails is said, and the picture is the picture
    let fails = 0; const throwing = VP.onTargetLetGo(() => { throw new Error(`a planted listener failure ${++fails}`); });   // r9270 (small): two failures, two messages — said ONCE (a fixed mark)
    const warns = []; const cw = console.warn; console.warn = (...a) => { warns.push(a.join(' ')); };
    let pic = null;
    try { pic = await VP.captureTarget(X.ch.url, TID); await sleep7(50); await until7(() => X.ch.known(authOf(X.dl)), 1500); await VP.captureTarget(X.ch.url, TID); await sleep7(50); } finally { console.warn = cw; throwing(); }
    rows.push({ road: 'failing listener', ok: !!(pic && pic.ok && pic.data === 'AAAA'), said: warns.filter((w) => w.includes('a listener of a tab\'s let-go failed') && fails >= 2 && w.includes('a planted listener failure')).length });
    await until7(() => X.ch.known(authOf(X.dl)), 1500);
    // (2) nothing is paired for a target no watch holds, a watch in the person's own mode, a tab already gone
    const p0 = X.ch.pairs();
    VP.tellTargetLetGo('FFFFEEEEDDDDCCCCBBBBAAAA99998888', { road: 'a stranger' }); await sleep7(80);
    const w7 = X.dl._watches.get(PID), mode0 = w7.mode;
    w7.mode = 'person'; await VP.captureTarget(X.ch.url, TID); await sleep7(120); w7.mode = mode0;
    const personLost = !X.ch.known(authOf(X.dl));
    const e7 = w7.targets.get(TID); w7.targets.delete(TID); VP.tellTargetLetGo(TID, { road: 'a gone tab' }); await sleep7(80); w7.targets.set(TID, e7);
    rows.push({ road: 'nothing paired', pairs: X.ch.pairs() - p0, personLost });
    // (the person's leg's end: the door pairs it again once the watch is the agent's again)
    VP.tellTargetLetGo(TID, { road: 'the person\'s leg\'s end' }); await until7(() => X.ch.known(authOf(X.dl)), 1500);
  } finally { await X.done(); }
  const names = { 'a page read': 'a picture / a take-over read', 'the live view': 'a live view\'s end', 'a navigation': 'a navigation from the address bar', 'the place hold\'s end': 'the geo hold\'s end' };
  for (const r of rows.slice(0, 4)) ok(r.ok && r.lost && r.back && r.pairs === 1, `⑦ after ${names[r.road]} (${r.road}): the page socket's close took the tab's authenticator; the watch's door paired it again ONCE — KNOWN within the bound`, J(r));
  ok(saidRoads === 1 && rows[0].said === 1, '⑦ (r9270, the MUST) …the five roads\' pairings said ONCE in the journal, by the tab (the first road\'s words)', J({ saidRoads, rows: rows.slice(0, 5).map((r) => [r.road, r.said]) }));
  const geo = rows[4];
  ok(geo.armed && geo.lost && geo.back && geo.pairs === 1, '⑦ after the geo hold\'s end: its socket held the tab flat; its close (SEEN) is told to the same listener — the door paired the authenticator again ONCE, KNOWN within the bound', J(geo));
  const [fl, none] = [rows[5], rows[6]];
  ok(fl.ok && fl.said === 1, '⑦ (r9091; r9270 small) a listener that FAILS is said ONCE — twice failing with two messages, one fixed mark — and changes nothing: the picture is the picture', J(fl));
  ok(none.pairs === 0 && none.personLost === true, '⑦ (r9091) nothing is paired for a target no watch holds, for a watch in the person\'s own mode (its tab\'s authenticator stays gone: the belt\'s, before an agent verb), nor for a tab already gone', J(none));
  // RED: the opener without its listener call — after a picture the tab's authenticator stays GONE. r9270 (2): a red is judged against a
  // copy that CAN tell — each copy's own listener set is forwarded into the real one (the watch listens there), and a with-tell copy
  // beside it (the same opener, unmutated) is the control: it pairs again
  const vsrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-viewport.js'), 'utf8');
  const M7 = mutantCopies('b8b15-s2-no-tell', REPO);
  const VPred = M7.load('src/server/browser-viewport.js', anchored(vsrc7, "  ws.on('close', (code) => { tellTargetLetGo(tid, { hard: hard || code === 1006, road }); });", "  ws.on('close', () => { /* (no tell) */ });", 'stage 2: the opener without its listener'));
  const VPctl = M7.load('src/server/browser-viewport.js', vsrc7, 'with-tell-control', { same: true });
  const picOf = async (VPx) => {
    const X2 = await world7(D);
    const fwd = VPx.onTargetLetGo((tid, o) => VP.tellTargetLetGo(tid, o));
    try { const a0 = authOf(X2.dl); await VPx.captureTarget(X2.ch.url, TID); const back = await until7(() => { const a = authOf(X2.dl); return a && a !== a0 && X2.ch.known(a) ? a : null; }, 300); return { lost: !X2.ch.known(a0), back: !!back, same: authOf(X2.dl) === a0 }; } finally { fwd(); await X2.done(); }
  };
  const ctl7 = await picOf(VPctl), red7 = await picOf(VPred);
  ok(ctl7.lost && ctl7.back, '⑦ CONTROL (r9270 (2)) a copy of the opener WITH its tell, its set forwarded into the real one: after a picture the door pairs again — the forwarding can tell', J(ctl7));
  ok(red7.lost && !red7.back && red7.same, '⑦ RED «the opener tells no one»: the same copy without the listener call — after a picture the tab\'s authenticator stays GONE', J(red7));
  // THE MUST (r9270): THE TWICE-A-SECOND ROAD — three pictures in a row: three pairings, ONE line (the mark by the profile and the tab);
  // the watch closing lets the mark go (one more line after it opens again). RED: the mark holding the dead id says a line each time
  const dsrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const threePics = async (Dm, { reopen = false } = {}) => {
    const X3 = await world7(Dm);
    const pic = async () => { const a0 = authOf(X3.dl); await VP.captureTarget(X3.ch.url, TID); return !!(await until7(() => { const a = authOf(X3.dl); return a && a !== a0 && X3.ch.known(a) ? a : null; }, 1500)); };
    const said = () => X3.lines.filter((l) => / — paired again/.test(l)).length;
    try {
      const p0 = X3.ch.pairs(); const backs = [await pic(), await pic(), await pic()];
      const out = { backs, pairs: X3.ch.pairs() - p0, said: said() };
      if (reopen) { X3.dl.disarm(PID, 'the leg closes the watch'); await X3.dl.arm(PID); await until7(() => X3.ch.known(authOf(X3.dl)), 3000); out.backAfter = await pic(); out.saidAfter = said(); }
      return out;
    } finally { await X3.done(); }
  };
  const t3 = await threePics(D, { reopen: true });
  ok(t3.backs.every(Boolean) && t3.pairs === 3 && t3.said === 1 && t3.backAfter && t3.saidAfter === 2, '⑦ (r9270, THE MUST) three pictures in a row: three pairings, ONE line — and once the watch closed and opened again, one more', J(t3));
  const t3red = await threePics(mutantCopies('b8b15-s2-dead-mark', REPO).load('src/server/browser-dialogs.js', anchored(dsrc7, "    say(pkReviveKey(w, e), `${w.profileId}: the passkey authenticator of tab", "    say(`pk-revive:${w.profileId}:${e.targetId}:${dead}`, `${w.profileId}: the passkey authenticator of tab", 'the mark by the authenticator')));
  ok(t3red.pairs === 3 && t3red.said === 3, '⑦ RED «the mark by the authenticator» (stage 2 as lined): three pictures say three lines', J(t3red));
  // TWO TOGETHER (r9270 small + the round's SHOULD): two page sockets of the tab CLOSED IN ONE TURN pair ONCE — each door reads LOST
  // outside the drain; the second's re-read inside the drain finds the first's pairing. FORMED when the second door's read was lost too:
  // that many lost reads before the first pairing (3 with the in-drain re-read, 2 without), else read again (at most three tries).
  // RED «pairs ONCE»: a pkRevive without its in-drain re-read pairs twice
  const twoAt = async (Dm, need) => {
    let last = null;
    for (let k = 1; k <= 3; k++) {
      const X4 = await world7(Dm);
      try {
        const pageUrl = X4.ch.url.replace(/\/devtools\/browser\/.*$/, `/devtools/page/${TID}`);
        const s1 = VP.openPageSocket(pageUrl, {}, WS.WebSocket, 'a page read'), s2 = VP.openPageSocket(pageUrl, {}, WS.WebSocket, 'a page read');
        const opened = (s) => new Promise((r) => { s.on('open', () => r(true)); s.on('error', () => r(false)); });
        await Promise.all([opened(s1), opened(s2)]);
        const n0 = X4.ch.log.length, p0 = X4.ch.pairs(), a0 = authOf(X4.dl);
        s1.close(); s2.close();   // ONE turn
        const back = await until7(() => { const a = authOf(X4.dl); return a && a !== a0 && X4.ch.known(a) ? a : null; }, 1500); await sleep7(100);
        const log = X4.ch.log.slice(n0), firstAdd = log.findIndex((x) => x.method === 'WebAuthn.addVirtualAuthenticator');
        const lostBefore = (firstAdd < 0 ? log : log.slice(0, firstAdd)).filter((x) => x.read === TID && x.lost).length;
        last = { tries: k, formed: lostBefore >= need, lostBefore, back: !!back, pairs: X4.ch.pairs() - p0 };
      } finally { await X4.done(); }
      if (last.formed) return last;
    }
    return last;
  };
  const two = await twoAt(D, 3);
  ok(two.formed && two.back && two.pairs === 1, '⑦ (r9091; r9270 small) two page sockets of one tab closed in ONE turn, each door\'s read LOST: the door pairs ONCE (each pairs inside the drain after a re-read)', J(two));
  const twoRed = await twoAt(mutantCopies('b8b15-s2-pairs-twice', REPO).load('src/server/browser-dialogs.js', anchored(dsrc7, "  const pkRevive = (w, e, why) => pkDrain(w, e, async () => (personTab(w, e) ? false : (await pkReadBack(w, e)) === 'lost' ? pkReviveNow(w, e, why) : false));", '  const pkRevive = (w, e, why) => pkDrain(w, e, async () => (personTab(w, e) ? false : pkReviveNow(w, e, why)));', 'no re-read inside the drain')), 2);
  ok(twoRed.formed && twoRed.pairs === 2, '⑦ RED «pairs ONCE» (the round\'s SHOULD): a pkRevive without its re-read inside the drain pairs twice for the two sockets', J(twoRed));
  // THE GEO HOLD TELLS EVERY TAB ITS SOCKET ATTACHED (r9270 (3)): a tab whose place the browser REFUSED (no site list: released, not
  // closed) is attached flat all the same — the hold's end tells it, the door pairs again. RED: a copy that tells only the tabs it
  // placed. And RED «the geo hold tells no one» (r9270 small) on the placed tab
  const gsrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-geo-hold.js'), 'utf8');
  const GHm = mutantCopies('b8b15-s2-geo', REPO);
  const geoAt = async (GHx, { refuse = [] } = {}) => {
    const X5 = await world7(D, { refuse });
    const G5 = GHx.create({ log: { log() { }, warn() { } } });
    try {
      const armed = await G5.arm(PID, { url: X5.ch.url, plan: GHx.planOf({ kind: 'place', latitude: 48.85, longitude: 2.35, accuracy: 25, sites: [] }) }).catch((e) => ({ ok: false, error: String(e) }));
      const unplaced = (G5.factOf(PID) || {}).unplaced || 0;
      const a0 = authOf(X5.dl); const tBack = Date.now(); G5.disarm(PID, 'the leg');
      const back = await until7(() => { const a = authOf(X5.dl); return a && a !== a0 && X5.ch.known(a) ? a : null; }, 300);   // the door pairs within ~50 ms here; a red waits its bound
      return { armed: !!(armed && armed.ok), unplaced, lost: !X5.ch.known(a0), back: !!back, ms: back ? Date.now() - tBack : null };   // r9388 (4): the control's own time inside its 300 ms bound, printed
    } finally { G5.dispose(); await X5.done(); }
  };
  const REFUSED = ['Emulation.setGeolocationOverride'];
  const g1 = await geoAt(GH, { refuse: REFUSED });
  ok(g1.unplaced >= 1 && g1.lost && g1.back, `⑦ (r9270 (3)) the geo hold's socket held a tab whose place the browser REFUSED: at the hold's end that tab is told too — the door paired the authenticator again (in ${g1.ms} ms of its 300 ms bound — r9388 (4))`, J(g1));
  const g1red = await geoAt(GHm.load('src/server/browser-geo-hold.js', anchored(gsrc7, "      ws.on('close', () => { for (const tid of new Set(attachedByThis.values())) {", "      ws.on('close', () => { for (const tid of new Set([...attachedByThis.keys()].filter((s) => h.tabs.has(s)).map((s) => attachedByThis.get(s)))) {", 'the placed tabs only')), { refuse: REFUSED });
  ok(g1red.unplaced >= 1 && g1red.lost && !g1red.back, '⑦ RED «the hold tells only the tabs it placed» (stage 2 as lined): the refused tab\'s authenticator stays GONE', J(g1red));
  const g2red = await geoAt(GHm.load('src/server/browser-geo-hold.js', anchored(gsrc7, "      ws.on('close', () => { for (const tid of new Set(attachedByThis.values())) {", "      ws.on('close', () => { for (const tid of new Set([])) {", 'the hold tells no one')));
  ok(g2red.armed && g2red.lost && !g2red.back, '⑦ RED «the geo hold tells no one» (r9270 small): after the hold\'s end the placed tab\'s authenticator stays GONE', J(g2red));
  // THE ARM CENSUS (r9270 small): every arm of the routes carries its conversation's target (the belt reads that verb's own tab — a
  // route that went back to the profile alone would turn no leg red: the reds mutate the watch's arm). The site reset's clear
  // (src/server/browser-propose.js siteResetClearer) is the NAMED arm without one: the person's approved act on the watch's own socket,
  // pressing nothing on a page. And the agent's own mediated page socket (src/server/cdp-mediator.js) is made by the ONE opener
  const armCensus = (src) => { const arms = src.split('\n').filter((l) => /\bD\.arm\(/.test(l)); return { arms: arms.length, bare: arms.filter((l) => !/\bD\.arm\(\s*\w+\.profileId\s*,\s*\{\s*target:\s*\w+\s*\}\s*\)/.test(l)).length }; };
  const rsrc7 = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
  const psrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-propose.js'), 'utf8');
  const msrc7 = fs.readFileSync(path.join(REPO, 'src/server/cdp-mediator.js'), 'utf8');
  const ac = armCensus(rsrc7), proposeArms = psrc7.split('\n').filter((l) => /\bdialogs\.arm\(/.test(l));
  const clearNamed = proposeArms.length === 2 && /function siteResetClearer\(\{ dialogs, keeper \}\) \{[\s\S]*?dialogs\.arm\(profileId, \{ budgetMs: 3000 \}\)[\s\S]*?dialogs\.arm\(profileId, \{ budgetMs: 5000 \}\)/.test(psrc7);
  const mediated = /p\.kind === 'page' \? require\('\.\/browser-viewport\.js'\)\.openPageSocket\(upUrl, uo, WebSocket, /.test(msrc7);
  ok(ac.arms >= 8 && ac.bare === 0 && clearNamed && mediated, `⑦ (r9270 small) THE ARM CENSUS: all ${ac.arms} arms of src/routes/browser.js carry their conversation's target; the site reset's clear is the named arm without one (siteResetClearer, its two arms); the agent's mediated page socket is made by the ONE opener`, J({ ac, proposeArms: proposeArms.length, clearNamed, mediated }));
  const acRed = armCensus(anchored(rsrc7, "  try { await D.arm(t.profileId, { target: t }); } catch { return false; }", "  try { await D.arm(t.profileId); } catch { return false; }", 'a route arm with the profile alone'));
  ok(acRed.bare === 1, '⑦ RED (the census\'s control) a route arm with the profile alone is counted by name', J(acRed));
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
