#!/usr/bin/env node
// A VIEW THAT STANDS AT ITS END STAYS AT ITS END — the rule (src/lib/chat-end.js, row B-7b3d), over a stand-in list and a stand-in observer.
// In a real page, at the desk and at a phone's size: scripts/test-chat-end-chrome.mjs.
// A scene is a list of rows with heights, a box, a scroll and one frame at a time: `frame()` = the last scroll told (with the box as it is by then),
// what the follow asked for, the browser's clamp, then the box observer. READING A LAYOUT CLAMPS, as in a browser: `clientHeight`, `scrollHeight` and `scrollTop` answer for the page as it is laid out now.
import './scratch.mjs';   // the scratch import first (test-architecture §113 pick C)
import { keepEnd, stoodAtEnd, AT_END_PX, HAND_MS } from '../src/lib/chat-end.js';

let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + JSON.stringify(e).slice(0, 800) : ''}`); } return c; };

/** a list `ch` high over rows of the heights given, standing `above` px short of its end; `may` = the pin, `hand` = the person moves it; `rule` = the rule under test */
function scene({ rows = [400, 400, 400], ch = 600, above = 0, may = () => true } = {}, rule = keepEnd) {
  const w = { rows: [...rows], ch, wide: 800, at: 0, kept: 0, asked: 0, hand: false, actAt: 0, n: 0, due: null, dueIn: 0, resize: null, live: 0, may, followAt: -1 };
  const full = () => Math.max(w.ch, w.rows.reduce((s, h) => s + h, 0)), clamp = () => { w.at = Math.min(w.at, Math.max(0, full() - w.ch)); };
  const list = { get clientHeight() { clamp(); return w.ch; }, get offsetWidth() { return w.wide; }, get scrollTop() { clamp(); return w.at; }, get scrollHeight() { clamp(); return full(); } };
  w.toEnd = () => { w.at = Math.max(0, full() - w.ch); };
  w.gap = () => list.scrollHeight - list.scrollTop - list.clientHeight;
  class Resize { constructor(f) { w.resize = f; } observe() { w.live++; } disconnect() { w.live--; w.resize = null; } }
  w.keeper = rule(list, { may: () => w.may(), moving: () => w.hand, keep: () => { w.kept++; w.toEnd(); w.followAt = w.n; }, follow: () => w.follow(), seen: () => w.seen, acted: (t) => w.actAt > t, followed: (t) => w.followAt >= t, ResizeObs: Resize,
    later: (f, ms) => { w.due = f; w.dueIn = ms; return 1; }, never: () => { w.due = null; } });
  /** the time the keeper asked for is over */
  w.wait = () => { const f = w.due; w.due = null; f?.(); };
  w.told = [w.ch, w.wide].join();
  w.resize?.();   // an observer tells of the box it finds
  const tell = () => { clamp(); w.seen = { st: w.at, sh: full(), ch: w.ch, t: w.n }; };
  w.toEnd(); w.at -= above; tell();
  w.add = (h) => w.rows.push(h);
  w.follow = () => { w.asked++; w.followAt = w.n; };
  /** a card of the live tail: it asks for the follow itself */
  w.card = (h) => { w.add(h); w.follow(); };
  w.line = (h) => w.keeper.line(() => w.add(h));
  w.frame = () => { w.n++; if (w.at !== w.seen.st) tell(); if (w.asked) { w.asked = 0; w.kept++; w.toEnd(); } clamp(); const now = [w.ch, w.wide].join(); if (now !== w.told) { w.told = now; w.resize?.(); } };
  return w;
}

console.log('① the box takes room: a view at its end stands at its end in the same frame');
{
  const w = scene(); w.ch -= 24; w.frame();
  check(`one line of the message box: kept (${w.gap()} px, once)`, w.gap() === 0 && w.kept === 1, { gap: w.gap(), kept: w.kept });
  for (let i = 0; i < 4; i++) { w.ch -= 24; w.frame(); }
  check(`four more lines, one a frame: kept each time (${w.kept} times)`, w.gap() === 0 && w.kept === 5, { gap: w.gap(), kept: w.kept });
  w.ch += 120; w.frame();
  check('the box small again: the browser puts the view at the end, nothing is written', w.gap() === 0 && w.kept === 5, { gap: w.gap(), kept: w.kept });
  w.frame(); w.frame();
  check('frames in which nothing changed: nothing', w.kept === 5);
  const f = scene({ above: 1.5 }); f.ch -= 30; f.frame();
  check('a fraction short of the end (a scaled screen) is the end', f.kept === 1 && f.gap() === 0, { kept: f.kept });
  const s = scene({ rows: [200, 100], ch: 600 }); s.ch = 250; s.frame();
  check('a conversation shorter than its list, the list now smaller than it: its end is in view', s.kept === 1 && s.gap() === 0, { kept: s.kept, gap: s.gap() });
}

{
  const b = scene(); b.ch -= 36; b.at += 23; b.frame();
  check('the browser puts back a scroll it had cut when the box was taller (23 of 36 px): it is the end still', b.kept === 1 && b.gap() === 0, { kept: b.kept, gap: b.gap() });
  const g = scene(); g.add(500); g.toEnd(); g.frame(); g.ch -= 36; g.at += 23; g.frame();
  check('…after a card came and was followed: counted from the last scroll', g.kept === 1 && g.gap() === 0, { kept: g.kept, gap: g.gap() });
}

console.log('② a line of the page\'s own');
{
  const w = scene(); w.line(40); w.frame();
  check('added below the edge: in view in the frame that draws it', w.kept === 1 && w.gap() === 0, { kept: w.kept, gap: w.gap() });
  w.line(40); w.line(30); w.frame();
  check('two in one frame: one write', w.kept === 2 && w.gap() === 0, { kept: w.kept });
  w.line(40); w.ch -= 60; w.frame();
  check('a line and then the box in one frame: at the end', w.gap() === 0, { kept: w.kept, gap: w.gap() });
  const v = scene(); v.ch -= 24; v.line(40); v.frame();
  check('the box and then a line, before its observer is told: at the end', v.kept === 1 && v.gap() === 0, { kept: v.kept, gap: v.gap() });
  const vr = scene({ above: 25 }), svr = vr.at; vr.ch -= 24; vr.line(40); vr.frame();
  check('…25 px above the end: not moved', vr.kept === 0 && vr.at === svr, { kept: vr.kept, svr, now: vr.at });
  const r = scene({ rows: [400, 400, 400, 35] }); r.keeper.line(() => { r.rows.pop(); r.keeper.line(() => r.add(60)); }); r.frame();
  check('one line taken away and another in its place, one change: at the end', r.kept === 1 && r.gap() === 0, { kept: r.kept, gap: r.gap() });
  const back = scene(); check('the door hands back what the change answers', back.keeper.line(() => 'the row') === 'the row');
  const t = scene(); let threw = ''; try { t.keeper.line(() => { t.add(40); throw new Error('drawn, then thrown'); }); } catch (e) { threw = e.message; } t.frame(); t.line(40); t.frame();
  check('a change that throws: thrown on, and the next line is kept as ever', threw === 'drawn, then thrown' && t.gap() === 0 && t.kept === 2, { threw, gap: t.gap(), kept: t.kept });
}

console.log('③ who reads stays, to the pixel');
{
  for (const above of [AT_END_PX, 3, 30, 49, 400]) {
    const w = scene({ above }); const st = w.at; w.ch -= 24; w.frame(); w.line(40); w.frame(); w.ch -= 200; w.frame();
    check(`${above} px above the end, the pin still on: the box, a line, a keyboard — not moved`, w.at === st && w.kept === 0, { st, now: w.at, kept: w.kept });
  }
  const o = scene(); const st = o.at; o.rows[2] += 180; o.frame(); o.ch -= 24; o.frame(); o.line(40); o.frame();
  check('a card opened by hand under the text being read: not moved', o.at === st && o.kept === 0, { st, now: o.at, kept: o.kept });
  const same = scene(); const at = same.at; same.rows[2] += 180; same.line(40); same.frame();
  check('…opened in the very frame a line comes: not moved', same.at === at && same.kept === 0, { at, now: same.at, kept: same.kept });
  const r = scene({ rows: [400, 400, 400, 35], above: 20 }), sr = r.at; r.keeper.line(() => { r.rows.pop(); r.keeper.line(() => r.add(60)); }); r.frame();
  check('one line taken away and another in its place, 20 px above the end: not moved', r.at === sr && r.kept === 0, { sr, now: r.at, kept: r.kept });
  const sh = scene({ above: 25 }), ssh = sh.at; sh.rows[0] -= 30; sh.ch -= 60; sh.frame();
  check('25 px above the end, the cards 30 px shorter in the frame the box shrinks: where it stood is not known, not moved', sh.at === ssh && sh.kept === 0, { ssh, now: sh.at, kept: sh.kept });
  // a taller box brings a reader to the end: the browser cuts the scroll, and puts back what it can when the box is small again
  const grown = (above = 30) => { const w = scene({ above }), st = w.at; w.ch += 36; w.frame(); return { w, st, end: w.gap() }; };
  const g = grown(); g.w.frame(); g.w.ch -= 36; g.w.at = g.st; g.w.frame(); const g1 = g.w.at; g.w.line(40); g.w.frame(); g.w.ch -= 24; g.w.frame();
  check('30 px above the end, the box 36 px taller (its end is in view) and small again: where they stood, through a line and a smaller box too', g.end === 0 && g1 === g.st && g.w.at === g.st && g.w.kept === 0, { end: g.end, st: g.st, g1, now: g.w.at, kept: g.w.kept });
  const p = grown(188); p.w.ch += 200; p.w.frame(); const pe = p.w.gap(); p.w.ch -= 100; p.w.frame(); p.w.frame(); p.w.ch -= 136; p.w.at = p.st; p.w.frame();
  check('188 px above it, a keyboard gone in two steps and back in two: where they stood', pe === 0 && p.w.at === p.st && p.w.kept === 0, { pe, st: p.st, now: p.w.at, kept: p.w.kept });
  const n = grown(); n.w.ch -= 36; n.w.frame();
  check('…a browser that puts nothing back: not moved', n.w.kept === 0 && n.w.gap() === 36, { kept: n.w.kept, gap: n.w.gap() });
  for (const back of [true, false]) {
    const o2 = scene(); o2.rows[2] += 180; const at0 = o2.at; o2.ch += 300; o2.frame(); const oe = o2.gap(); o2.ch -= 300; if (back) o2.at = at0; const at1 = back ? at0 : o2.at; o2.frame(); o2.ch -= 24; o2.frame();
    check(`a card opened by hand at the end (no scroll is told), the box 300 px taller and small again, the scroll ${back ? 'put back' : 'left where it was cut to'}: not moved`, oe === 0 && o2.at === at1 && o2.kept === 0, { oe, at0, at1, now: o2.at, kept: o2.kept });
  }
  const short = (above) => { const w = scene({ rows: [400, 200], ch: 480, above }), st = w.at; w.ch = 720; w.frame(); const whole = w.gap() === 0 && w.at === 0; w.frame(); w.ch = 480; w.frame(); return { w, st, whole }; };
  const s1 = short(60), s2 = short(0);
  check('60 px above the end of a chat shorter than the box is by then (all of it in view), the box small again: not taken down', s1.st === 60 && s1.whole && s1.w.kept === 0 && s1.w.at <= s1.st, { st: s1.st, now: s1.w.at, kept: s1.w.kept });
  check('…who stood at its end: the end', s2.st === 120 && s2.whole && s2.w.kept === 1 && s2.w.gap() === 0, { st: s2.st, kept: s2.w.kept, gap: s2.w.gap() });
  const e1 = scene(); e1.card(50); e1.ch += 60; e1.frame(); e1.ch -= 60; e1.frame();
  check('a card came and was followed in the very frame the box got taller: at the end, never a reader', e1.gap() === 0 && e1.kept === 2, { gap: e1.gap(), kept: e1.kept });
  const a = grown(); a.w.actAt = a.w.n; a.w.ch -= 36; a.w.frame();
  check('…a wheel down at that end since: they stand there, kept', a.w.kept === 1 && a.w.gap() === 0, { kept: a.w.kept });
  const c = grown(); c.w.card(50); c.w.frame(); c.w.ch -= 36; c.w.frame();
  check('…a card came and was followed: kept', c.w.kept === 2 && c.w.gap() === 0, { kept: c.w.kept });
  const c0 = grown(); c0.w.follow(); c0.w.frame(); c0.w.ch -= 36; c0.w.frame();
  check('…the view followed its end with nothing new to show (a card that kept its height): kept', c0.w.kept === 2 && c0.w.gap() === 0, { kept: c0.w.kept });
  const q = scene({ above: 30 }); q.n = 5; q.actAt = 5; q.ch += 36; q.frame(); q.ch -= 36; q.frame();
  check('…a message sent from there, the box small again by it: kept', q.kept === 1 && q.gap() === 0, { kept: q.kept, gap: q.gap() });
  const y = scene(); y.ch += 100; y.frame(); y.ch += 100; y.frame(); y.ch += 50; y.frame(); const ye = y.gap(); y.ch -= 250; y.frame();
  check('a view AT its end, the box taller over three frames (a keyboard going) and small again: the end, never a reader', ye === 0 && y.kept === 1 && y.gap() === 0, { ye, kept: y.kept, gap: y.gap() });
  const z = scene(); z.ch -= 24; z.frame(); z.ch += 60; z.resize(); z.ch -= 36; z.resize();
  check('…our own write, its scroll not told yet, and a taller box behind it: the same', z.kept === 2 && z.gap() === 0, { kept: z.kept, gap: z.gap() });
  const x = scene(); x.ch -= 24; x.frame(); x.ch -= 40; x.frame(); x.ch += 12; x.resize(); const xe = x.gap(); x.ch -= 40; x.frame();
  check('…a keyboard coming, the view turned to its short form in the same frame (a little of the box given back): the same', xe === 0 && x.gap() === 0 && x.kept === 3, { xe, gap: x.gap(), kept: x.kept });
  const u = scene({ may: () => false }); const su = u.at; u.ch -= 24; u.frame(); u.line(40); u.frame();
  check('the pin off (a jump landed at the very end of what is drawn): not moved', u.at === su && u.kept === 0);
}

console.log('④ a hand on the list');
{
  const w = scene(); w.hand = true; w.at -= 1; w.ch -= 24; w.frame(); w.at -= 39; w.frame(); w.hand = false; w.wait(); w.frame();
  check('the box grows in the first frame of a notch up: the notch stays', w.kept === 0 && w.gap() === 64, { kept: w.kept, gap: w.gap() });
  const l = scene(); l.hand = true; l.line(40); l.frame(); l.at -= 40; l.frame(); l.hand = false; l.wait(); l.frame();
  check('…a line comes in it: the notch stays', l.kept === 0 && l.gap() === 80, { kept: l.kept, gap: l.gap() });
  const n = scene(); n.hand = true; n.ch -= 24; n.frame(); const asked = n.dueIn; n.wait(); const under = n.kept, still = !!n.due; n.hand = false; n.wait();
  check(`a hand that moved nothing (a card's own scroller, a finger at rest): the end is owed, asked for each ${HAND_MS} ms while the hand is there, and given once it is off`, under === 0 && still && asked === HAND_MS && n.kept === 1 && n.gap() === 0, { asked, under, still, kept: n.kept, gap: n.gap() });
  n.wait(); n.frame(); check('given once', n.kept === 1);
  const g = scene(); g.hand = true; g.ch -= 24; g.frame(); g.line(40); g.frame(); g.line(30); g.frame(); g.hand = false; g.wait();
  check('the box and two lines under one hand: all of it given', g.kept === 1 && g.gap() === 0, { kept: g.kept, gap: g.gap() });
  const e = scene(); e.hand = true; e.ch -= 24; e.frame(); e.hand = false; e.ch -= 24; e.frame();
  check('the hand off, the box changes before the time is over: given in that frame', e.kept === 1 && e.gap() === 0 && !e.due, { kept: e.kept, gap: e.gap() });
  const d = scene(); d.hand = true; d.ch -= 24; d.frame(); d.at += 9; d.frame(); d.hand = false; d.wait();
  check('…the hand still goes DOWN by its last pixels: given', d.kept === 1 && d.gap() === 0, { kept: d.kept, gap: d.gap() });
  let on = true; const v0 = scene({ may: () => on }); v0.hand = true; v0.ch -= 24; v0.frame(); on = false; v0.wait(); const asks = !!v0.due; on = true; v0.hand = false; v0.wait(); v0.frame();
  check('owed under a held hand, and the view follows no more (a jump, another tab): the clock is asked for no longer, nothing is given', asks === false && v0.kept === 0, { asks, kept: v0.kept });
  const f = scene(); f.hand = true; f.ch -= 36; f.frame(); f.at += 1; f.frame(); f.ch += 36; f.hand = false; f.frame(); const fe = f.gap(); f.ch -= 36; f.frame();
  check('…a finger that trembles by a pixel, the box back to what it was before it is off: the end, not a reader', fe === 0 && f.gap() === 0 && f.kept === 2, { fe, gap: f.gap(), kept: f.kept });
  const c = scene(); c.hand = true; c.ch -= 24; c.frame(); c.rows[2] += 180; const at = c.at; c.hand = false; c.wait(); c.frame(); c.ch -= 24; c.frame(); c.line(40); c.frame();
  check('owed, and then the last card opened by hand: that one reads, nothing is given', c.kept === 0 && c.at === at, { kept: c.kept, at, now: c.at });
}

console.log("④b what the view's own scroll handler asks before it takes the pin off: does it stand there still");
{
  const w = scene(); w.ch += 240; w.frame(); w.ch -= 60; const g = w.gap(), s = w.keeper.stays(); w.frame();
  check(`the box ${g} px smaller in the very frame a scroll is told: it stands there, and its observer gives the rest`, g === 60 && s === true && w.gap() === 0 && w.kept === 1, { g, s, gap: w.gap(), kept: w.kept });
  const up = scene(); up.at -= 60; const r = scene({ above: 60 }); r.ch -= 60;
  check('60 px up by a hand, the box as it was; and 60 px above the end, the box smaller: neither does', up.keeper.stays() === false && r.keeper.stays() === false);
  const h = scene(); h.hand = true; h.ch -= 60; const at1 = h.keeper.stays(); h.frame(); const rest = h.keeper.stays(); h.hand = false; const off = h.keeper.stays(), clock = h.due; h.at -= 3;
  check('a hand on the list: the handler judges as ever, the box smaller in that frame or a frame ago; the hand off, its end owed still: it stands there, and nothing is owed any more (the asker follows); 3 px up: it does not', at1 === false && rest === false && off === true && clock === null && h.keeper.stays() === false, { at1, rest, off });
  const c = scene({ above: 40 }); c.rows[0] -= 45; c.ch -= 90; c.seen = { ...c.seen, sh: 1155 };
  check('40 px above the end, the cards 45 px shorter and the box 90 px smaller in that frame: by the scroll height told BEFORE this scroll it does not. RED: by the one told now it does', c.keeper.stays(1200) === false && c.keeper.stays() === true, { gap: c.gap() });
  const b = scene({ above: 30 }); b.ch += 36; b.frame(); b.ch -= 60; const u = scene({ may: () => false }); u.ch -= 60; const d = scene(); d.ch -= 60; d.keeper.dispose();
  check('a reader brought to the end by a taller box, a view that follows nothing, a disposed one: no', b.keeper.stays() === false && u.keeper.stays() === false && d.keeper.stays() === false);
}

console.log('⑤ a hidden view, a new width, the end');
{
  let shown = true; const w = scene({ may: () => shown });
  shown = false; const ch = w.ch; w.ch = 0; w.frame(); w.line(40); w.frame();
  check('hidden (no box at all): nothing', w.kept === 0);
  shown = true; w.ch = ch; w.toEnd(); w.frame(); w.ch -= 24; w.frame();
  check('shown again with the box it had: the next line counts from it', w.kept === 1 && w.gap() === 0, { kept: w.kept, gap: w.gap() });
  const v = scene(); const sv = v.at; v.wide = 500; v.ch -= 100; v.rows[0] += 200; v.frame();
  check('a new width wraps the text anew: where the view stood is not known, nothing is written', v.kept === 0 && v.at === sv);
  v.toEnd(); v.ch -= 24; v.frame();
  check('…and the next change at that width is kept', v.kept === 1 && v.gap() === 0, { kept: v.kept });
  const d = scene(); d.hand = true; d.ch -= 24; d.frame(); d.hand = false; d.keeper.dispose(); const clock = d.due; d.wait(); d.ch -= 24; d.frame(); d.line(40); d.frame();
  check('disposed: the observer off, what was owed is not given, a line is only drawn', d.live === 0 && clock === null && d.kept === 0 && d.rows.length === 4, { live: d.live, kept: d.kept });
  let drawn = 0; const n = keepEnd({ clientHeight: 0 }, { may: () => true, keep: () => { }, ResizeObs: null }); n.line(() => { drawn++; }); n.dispose();
  check('no observer in this browser: a line is drawn, and it is disposed like any other', drawn === 1);
  // r17962: who left the end is told of what covers it (the view's ↓): the box, or a line of the page's own, changed while nobody follows
  let may = false, told = 0; const c = scene({ above: 30 }, (list, o) => keepEnd(list, { ...o, may: () => may, drawn: () => { told++; } }));
  c.frame(); const none = told; c.ch -= 40; c.frame(); const box = told; c.line(40); const line = told; c.frame(); c.keeper.dispose(); c.line(40);
  check('a reader who left: told of the box that got smaller and of a line that came, once each; not by a frame in which nothing changed, nor once disposed', none === 0 && box === 1 && line === 2 && told === 2 && c.kept === 0, { none, box, line, told });
}

console.log('⑥ the reds: what each half of the rule is for');
{
  const pinOnly = (list, o) => { let box = 0; const ro = new o.ResizeObs(() => { if (box > 0 && list.clientHeight !== box && o.may()) o.keep(); box = list.clientHeight; }); ro.observe(list); return { line: (f) => f(), dispose() { ro.disconnect(); } }; };
  const r = scene({ above: 30 }, pinOnly); const st = r.at; r.ch -= 24; r.frame();
  check(`RED: by the pin alone a reader 30 px above the end is moved (${r.at - st} px)`, r.at !== st);
  const g = { sh: 1970, st: 1375, chWas: 600 };
  check('RED: a distance below nothing is not the end by itself (a reader 25 px above it, the cards 30 px shorter), nor is it never the end', g.sh - g.st - g.chWas < AT_END_PX && stoodAtEnd({ ...g, shSeen: 2000 }) === false && stoodAtEnd({ ...g, shSeen: 1970 }) === true);
  const blind = (list, o) => keepEnd(list, { ...o, moving: () => false });
  const h = scene({}, blind); h.hand = true; h.at -= 1; h.ch -= 24; h.frame();
  check('RED: with no word about the hand the first frame of a notch is taken back', h.kept === 1 && h.gap() === 0);
  const deaf = scene({ above: 30 }, (list, o) => keepEnd(list, { ...o, seen: () => ({ sh: 1200 }) })), sd = deaf.at; deaf.ch += 36; deaf.frame(); deaf.ch -= 36; deaf.at = sd; deaf.frame();
  check(`RED: without the place last told a reader brought to the end by a taller box is held there (${deaf.at - sd} px)`, deaf.at - sd === 30 && deaf.kept === 1, { sd, now: deaf.at });
  const unasked = scene({}, (list, o) => keepEnd(list, { ...o, followed: () => false })); unasked.card(50); unasked.ch += 60; unasked.frame(); unasked.ch -= 60; unasked.frame();
  check(`RED: with no word about the view's own follow a view at its end is taken for a reader, ${unasked.gap()} px lost`, unasked.gap() === 60 && unasked.kept === 1, { gap: unasked.gap(), kept: unasked.kept });
  const byBox = scene({}, (list, o) => keepEnd(list, { ...o, seen: () => (o.seen() && { ...o.seen(), ch: 700 }) })); byBox.ch += 100; byBox.frame(); byBox.ch += 100; byBox.frame(); byBox.ch -= 200; byBox.frame();
  check(`RED: the place told read against another box than its own (the one before): a view at its end is taken for a reader, ${byBox.gap()} px lost`, byBox.gap() === 200 && byBox.kept === 0, { gap: byBox.gap(), kept: byBox.kept });
  const two = scene({ rows: [400, 400, 400, 35], above: 20 }), s2 = two.at; two.rows.pop(); two.line(60); two.frame();
  check(`RED: a line taken away BEFORE the door is asked moves the reader (${two.at - s2} px): the two are one change`, two.at !== s2);
}

console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
