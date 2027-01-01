'use strict';
// THE CHART OF A TEAM: which lines it has, where each card stands, and which way a line goes round a card (row B-5418; the law of where they stand is the owner's own, accepted on 2026-12-31). PURE (CJS), imports nothing.
//
// THE HUB LAYS IT OUT AND HANDS THE PLACES ON (src/server/team-chart.js), one picture for a wide window and one for a narrow one (FORMS), each asked for by the pages of that form; the page draws what it is given.
//   WHOEVER DEALS WITH MANY HAS ROOM, AND A HELPER STANDS BESIDE THE ONE IT DEALS WITH. How many partners somebody has is how its talk is shared out (`partners`: 1 where all of it is with one, 5 where it is shared evenly among five). The push
//   between two cards grows with the partners of both; a line is to be as long as the partners of its LESS connected end say, and a little shorter where much is said. So nobody is put anywhere by a rule about helpers: they are drawn there.
//   LINES. Talk: what two wrote to each other alone, by name or as a task handed over, from LEAST on. A post to a whole group is no line. Who manages whom: an arrow, where the right is over somebody by name. Whoever may manage the whole team, the
//   lead before all, has a word on its card for it and no arrow to each: they would be lines everywhere. Whoever has no way over lines to whoever opened it, else to the lead, is held there by a bond that nobody sees (`bondsOf`): so a team that has said nothing yet stands round its lead, and each helper beside the one that opened it.
//   NO LINE BEHIND A CARD, and no card nearer to another than the form's gap, or than ARROW where one manages the other. The places are searched for that (`search`); where a line cannot go straight all the same, it is led round (`road`).
//   IT STAYS CALM. The next picture begins at the places that stand. Whoever has nothing new keeps its place, but to make room, for a card or for a line: new is one that comes, a line that comes, and one that is louder by more
//   than LOUDER than it was when the two were last placed by it, so that many small steps count as well (`drawn` goes from picture to picture). To go costs something, so each goes by as much as what is new is worth, and whoever has nothing new no further
//   than STRIDE. Where one is to stand is worked out once (`goal`) and gone to by no more than STRIDE in one picture; `short` says that somebody is on its way still, and whoever keeps the picture lays the next one from it, though nothing else is new.
//   What would move less than STILL does not move. Only a team that was never drawn is laid out from many beginnings.
//   WHAT IT COSTS IS COUNTED IN STEPS (one card looked at against another card or against a line, one line against another), never in time: BUDGET is all that a picture may take, and WAYS what the lines may that are led round cards; past that they go
//   straight. (An agent opens fifty members at the most. By hand there may be more, and then a picture takes up to three times as much.) A first one is tried again from other beginnings while something is wrong with it, within BUDGET. A card that is tried elsewhere is judged by what it touches alone (`share`), never the whole picture anew.
//   IT CAN BE DONE A PIECE AT A TIME: `drawing` is the same work, and stops every SLICE steps for whoever has other things to do in between.
const FORMS = Object.freeze({ wide: Object.freeze({ ratio: 1.55, gap: 38, room: 51500 }), tall: Object.freeze({ ratio: 0.72, gap: 22, room: 35000 }) });   // how wide a picture is for its height, how near two cards may stand, and how much of it each card has
const ARROW = 44;   // …and two of whom one manages the other, in either form: an arrow that is shorter does not show which way it points
const EDGE = 24, ROUND = 10, CLEAR = 5;   // …around the whole picture; between a card and a line that goes round it; and how near a straight one may pass
const BUDGET = 3000000, NEXT = 300000, TRIES = 3, SLICE = 8000, ROUNDS = 200, STRIDE = 90, STILL = 8, LOUDER = 0.15;
const ASTRAY = 15;   // …and the same of one that has just come: the others stand already, and it is the one that goes round them
const SMALL = 0.6, READ = 0.8, LARGE = 1.25;   // no picture that shows everybody is drawn smaller than SMALL of its size, nor larger than LARGE by itself; READ: where it does not show them all, so large that it is read with ease
const WAYS = 400000, ROUND_MOST = 12, CROSS_MOST = 300;   // …steps for the lines; so many cards one line is led round; and where one crosses others is looked at against the loudest so many
const LEAST = 3, LOUD = 20;               // so many messages are a line; and in a team where nobody wrote more than LOUD to one other, its thickest line is not the thickest there is
/** what a thing that is wrong weighs: a card behind a line, two lines that cross, a card nearer than the gap, a stranger nearer to a helper than its one partner; how long the lines are; how far one is from where it was drawn to. In a next picture: that one moves who has nothing new, how far one goes, a line that is longer than it is to be, and two that are nearer than they are to be */
const BEHIND = 9, CROSS = 1.6, FAINT = 0.2, TIGHT = 60, LONE = 8, LONG = 1 / 1500, AWAY = 26, STAYS = 2.5, GOES = 3, DRAWN = 6, ROOM = 4;
/** the rights that are had over somebody and show as an arrow: the others change nothing about whom they are over */
const ARROWS = Object.freeze(['end', 'set', 'give', 'context']);
const pairOf = (a, b) => [a, b].sort().join(' ');

/**
 * THE LINES. `here`: everybody on the picture; `lead`; `rights`: { key: [{ act, whole, now: [keys] }] }, what each member has and whom it reaches now (src/team-rights.js rowsOf); `pairs`: [{ a, b, direct, named, handed }], who wrote to whom
 * (src/team-talk.js pairsOf) → { lines: [{ a, b, talk, ab, ba }], whole: [keys] }: `talk` = so many messages, 0 below LEAST; `ab` = a manages b by name; `whole` = whoever may manage the whole team, whoever leads among them
 */
function linesOf({ here, lead = null, rights = {}, pairs = [] }) {
  const over = new Map(), whole = new Set(here.includes(lead) ? [lead] : []);
  for (const a of here) if (a !== lead) for (const r of rights[a] || []) if (ARROWS.includes(r.act)) { if (r.whole) whole.add(a); else for (const b of r.now) if (b !== a && b !== lead && here.includes(b)) { if (!over.has(a)) over.set(a, new Set()); over.get(a).add(b); } }
  const said = new Map(pairs.map((p) => [pairOf(p.a, p.b), (Number(p.direct) || 0) + (Number(p.named) || 0) + (Number(p.handed) || 0)])), lines = [];
  for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) {
    const a = here[j], b = here[i], n = said.get(pairOf(a, b)) || 0, talk = n >= LEAST ? n : 0, by = (x, y) => over.has(x) && over.get(x).has(y), ab = by(a, b), ba = by(b, a);
    if (talk || ab || ba) lines.push({ a, b, talk, ab, ba });
  }
  return { lines, whole: here.filter((k) => whole.has(k)) };
}
/** how much is said on a line, against the most that is said on any: 0 to 1. The page draws it as thick */
const loudest = (lines) => lines.reduce((n, l) => Math.max(n, l.talk), LOUD), loud = (talk, most) => Math.log1p(talk) / Math.log1p(most);

// ── a card ──
const FONT = 14, UNDER = 12, SIDES = 44, NARROW = 96, WIDEST = 240;
/** about how wide a text is, in the size of its letters: no page is asked, for the hub lays out for all of them. By the bold letters of a wide common face (Noto Sans, held against its own widths by the suite); a page whose face is wider still makes its
 *  letters a little smaller (src/lib/team-chart-view.js fit) */
const long = (s) => [...s].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 1 : /[mwMW@%]/.test(c) ? 0.97 : /[ ,.:;'’!|iljI()[\]·-]/.test(c) ? 0.34 : /[rtf]/.test(c) ? 0.46 : /[sczkvxyJ]/.test(c) ? 0.55 : /[A-Z&+=<>~#]/.test(c) ? 0.76 : 0.63), 0);
/** A NAME AS IT STANDS ON A CARD → { lines: [one or two], under: the second is what the first one has it for }. It is whole: «a · b» on two lines, and so is one that is too long for one */
function nameOn(name) {
  const s = String(name || '').trim(), dot = s.indexOf(' · '); if (dot > 0) return { lines: [s.slice(0, dot), s.slice(dot + 3)], under: true }; if (long(s) * FONT + SIDES <= WIDEST) return { lines: [s], under: false };
  const cs = [...s], half = cs.length / 2, cuts = cs.flatMap((c, i) => (i > 0 && (c === ' ' || c.codePointAt(0) >= 0x2e80) ? [i] : [])), at = cuts.length ? cuts.reduce((b, i) => (Math.abs(i - half) < Math.abs(b - half) ? i : b)) : 0;
  return at ? { lines: [cs.slice(0, at).join('').trim(), cs.slice(at).join('').trim()], under: false } : { lines: [s], under: false };
}
/** → { w, h } of the card of `name`; `all`: under it stands that it manages the whole team; `lead`: that it leads, as well. Such a card is no wider than its words ask for: a wider one was read as one that has more to say */
function cardOf(name, all = false, lead = false) {
  const { lines, under } = nameOn(name), w = Math.max(...lines.map((l, i) => long(l) * (i && under ? UNDER : FONT)), all ? (lead ? 96 : 56) : 0) + SIDES;
  return { w: Math.round(Math.max(NARROW, Math.min(WIDEST, w))), h: 40 + 16 * (lines.length - 1 + (all ? 1 : 0)) };
}

// ── a label ──
const BOX = Object.freeze({ least: 168, most: 250, line: 20, head: 54, sides: 62 });
/** → { w, h } of the box of a label: its name with its sign, who is under it in words, and whoever leads it (`led`) as the conversation that it is. A box is no card: it is higher, and wide enough for those words at any count */
function boxOf(name, led = '') {
  const w = Math.max(long(String(name || '')) * FONT + BOX.sides, led ? long(led) * UNDER + BOX.sides + 30 : 0);
  return { w: Math.round(Math.max(BOX.least, Math.min(BOX.most, w))), h: BOX.head + (led ? BOX.line + 4 : 0) };
}

// ── the way of a line ──
/** does the way from (ax, ay) to (bx, by) pass through the box of 2·hw by 2·hh around (cx, cy) */
function through(ax, ay, bx, by, cx, cy, hw, hh) {
  let from = 0, to = 1; const dx = bx - ax, dy = by - ay, ox = ax - cx, oy = ay - cy;
  if (Math.abs(dx) < 1e-9) { if (Math.abs(ox) >= hw) return false; } else { const s = (-hw - ox) / dx, e = (hw - ox) / dx; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); if (from >= to) return false; }
  if (Math.abs(dy) < 1e-9) { if (Math.abs(oy) >= hh) return false; } else { const s = (-hh - oy) / dy, e = (hh - oy) / dy; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); if (from >= to) return false; }
  return true;
}
/** does the way from p to q pass behind the card `c` ({ x, y, w, h }, its middle), or closer to it than `m` */
const hits = (p, q, c, m = CLEAR - 1) => through(p.x, p.y, q.x, q.y, c.x, c.y, c.w / 2 + m, c.h / 2 + m);
/** the shortest way from p to q past `cards`: by their corners */
function past(p, q, cards, spent) {
  const at = [p, q, ...cards.flatMap((c) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: c.x + i * (c.w / 2 + ROUND), y: c.y + j * (c.h / 2 + ROUND) })))];
  const far = at.map(() => Infinity), from = at.map(() => -1), left = new Set(at.keys()); far[0] = 0;
  while (left.size) {
    let n = -1; for (const i of left) if (n < 0 || far[i] < far[n]) n = i; if (n === 1 || far[n] === Infinity) break; left.delete(n);
    for (const i of left) { const d = far[n] + Math.hypot(at[i].x - at[n].x, at[i].y - at[n].y); if (d >= far[i]) continue; spent.ways += cards.length; if (!cards.some((c) => hits(at[n], at[i], c, ROUND - 1))) { far[i] = d; from[i] = n; } }
  }
  const way = []; for (let i = from[1]; i > 0; i = from[i]) way.unshift(at[i]); return way;
}
/** THE BENDS OF THE LINE from the card `a` to the card `b`, [] where it goes straight: it passes behind nobody, but where that would lead it round more than ROUND_MOST. `at`: { key: { x, y, w, h } }, the middle of each card and its size; `spent.ways`: what it took */
function road(a, b, at, spent = { ways: 0 }) {
  const others = Object.keys(at).filter((k) => k !== a && k !== b), round = new Set(); let way = [];
  for (;;) {
    const all = [at[a], ...way, at[b]]; spent.ways += others.length; const more = others.filter((k) => !round.has(k) && all.some((p, i) => i > 0 && hits(all[i - 1], p, at[k]))); if (!more.length) return way.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    for (const k of more) round.add(k); if (round.size > ROUND_MOST) return []; way = past(at[a], at[b], [...round].map((k) => at[k]), spent);
  }
}

// ── where each stands ──
/** a chance that is the same each time */
const chanceOf = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
/** WHAT HOLDS THEM TOGETHER: each line; and whoever has no way over lines to whom it was opened by (`beside`, else the lead) has a bond to that one, which is not drawn. So nobody drifts off, alone or with its helpers
 *  → [{ i, j, w, s, line, both, of }]: `w` = how much is said, `s` = the same from 0 to 1, `line` = it is drawn, `both` = talk and a right, `led` = a right, `of` = whose bond it is where it is not drawn */
function bondsOf(here, lines, beside, lead) {
  const ix = new Map(here.map((k, i) => [k, i])), most = loudest(lines), up = here.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const bonds = lines.map((l) => { const i = ix.get(l.a), j = ix.get(l.b); up[top(i)] = top(j); return { i, j, w: Math.max(1, l.talk), s: loud(Math.max(1, l.talk), most), line: true, both: l.talk > 0 && (l.ab || l.ba), led: !!(l.ab || l.ba) }; });
  here.forEach((k, j) => { const by = ix.has(beside[k]) && beside[k] !== k ? beside[k] : lead; if (k === lead || !ix.has(by) || by === k) return; const i = ix.get(by); if (top(i) === top(j)) return; up[top(j)] = top(i); bonds.push({ i, j, w: 1, s: loud(1, most), line: false, both: false, led: false, of: k }); });
  return bonds;
}
/** HOW MANY PARTNERS each has: the exponent of the entropy of what it says, 1 where all of it is with one, 5 where it is shared evenly among five; a half for whoever has nobody */
function partners(n, bonds) {
  const sum = new Array(n).fill(0), e = new Array(n).fill(0); for (const l of bonds) { sum[l.i] += l.w; sum[l.j] += l.w; }
  for (const l of bonds) for (const i of [l.i, l.j]) e[i] -= (l.w / sum[i]) * Math.log(l.w / sum[i]); return e.map((v, i) => (sum[i] ? Math.exp(v) : 0.5));
}

/**
 * THE BOARD: where the cards stand just now (`x`, `y`), and what is wrong with that. `cards`: [{ w, h }]; `gap`: no two nearer than that; `room2`: { least: [[]], sq }, how far each two are to be from each other, in a square; `home`: { x, y, W, H }, where the pull has put each. In a next picture
 * `next`: { x, y, free: [], want: [], unit }: where each stands, who has something new, and how long each bond is to be at the most; who has nothing new is moved only where that puts something right, and never further than STRIDE → { x, y, room(i, j), share(i, most), whole() }
 */
function board(cards, bonds, gap, spent, { home = null, next = null, room2 = null } = {}) {
  const n = cards.length, x = new Float64Array(n), y = new Float64Array(n), w = cards.map((c) => c.w / 2), h = cards.map((c) => c.h / 2), lines = bonds.filter((l) => l.line).sort((a, b) => b.s - a.s), own = cards.map((_, i) => lines.filter((l) => l.i === i || l.j === i));
  const all = cards.map((_, i) => bonds.filter((l) => (!next || l.line || next.free[l.j]) && (l.i === i || l.j === i))), only = all.map((l, i) => (l.length === 1 ? (l[0].i === i ? l[0].j : l[0].i) : -1)), lone = only.flatMap((p, i) => (p < 0 ? [] : [i]));   // `only`: the one partner of whoever has one, `lone`: those. (In a next picture a bond that is not drawn counts for one that comes)
  const led = new Set(bonds.flatMap((l) => (l.led ? [l.i * n + l.j, l.j * n + l.i] : []))), least = (i, j) => (led.size && led.has(i * n + j) ? Math.max(gap, ARROW + 1) : gap);   // (how near these two may stand)
  /** how much room there is between two of them, the longer way of both; and as the eye has it */
  const room = (i, j) => Math.max(Math.abs(x[i] - x[j]) - w[i] - w[j], Math.abs(y[i] - y[j]) - h[i] - h[j]), dist = (i, j) => Math.hypot(Math.max(0, Math.abs(x[i] - x[j]) - w[i] - w[j]), Math.max(0, Math.abs(y[i] - y[j]) - h[i] - h[j]));
  const behind = (l, k) => k !== l.i && k !== l.j && through(x[l.i], y[l.i], x[l.j], y[l.j], x[k], y[k], w[k] + CLEAR + (l.both ? 6 : 0), h[k] + CLEAR + (l.both ? 6 : 0));   // (a line of both kinds is two, side by side)
  const side = (l, k) => Math.sign((x[l.j] - x[l.i]) * (y[k] - y[l.i]) - (y[l.j] - y[l.i]) * (x[k] - x[l.i])), cross = (l, m) => m.i !== l.i && m.i !== l.j && m.j !== l.i && m.j !== l.j && side(l, m.i) !== side(l, m.j) && side(m, l.i) !== side(m, l.j);
  /** a stranger `k` is nearer to `c` than its one partner, `d` away: whoever has that same partner is none */
  const nearer = (c, k, d) => { if (k === c || k === only[c] || only[k] === only[c] || only[k] === c) return 0; const g = dist(c, k) - d - 6; return g < 0 ? (next && next.free[c] ? ASTRAY : LONE) * Math.min(1, 0.4 - g / 60) : 0; };
  const tight = (i, j) => { const g = room(i, j), m = least(i, j); return g < m ? TIGHT * ((m - g) / m) ** 2 : 0; }, met = (l) => { let c = 0, k = 0; for (; k < lines.length && k < CROSS_MOST && l.s * lines[k].s >= FAINT; k++) if (cross(l, lines[k])) c += l.s * lines[k].s; spent.steps += k; return c * CROSS; };
  const square = (i, j) => { const dx = (x[i] - x[j]) / room2.sq, dy = (y[i] - y[j]) * room2.sq; return Math.sqrt(dx * dx + dy * dy); }, close = (i, j) => { if (!room2) return 0; const less = 1 - square(i, j) / room2.least[i][j]; return less > 0 ? ROOM * less * less : 0; };
  const away = (i) => {
    if (home) return AWAY * ((x[i] - home.x[i]) ** 2 / home.W ** 2 + (y[i] - home.y[i]) ** 2 / home.H ** 2); if (!next) return 0; const d = ((x[i] - next.x[i]) ** 2 + (y[i] - next.y[i]) ** 2) / next.unit ** 2, goes = GOES * d; if (!next.free[i]) return d ? (d * next.unit ** 2 > STRIDE ** 2 ? Infinity : STAYS + goes) : 0;
    let c = goes; for (const l of all[i]) { const more = square(l.i, l.j) / next.want[l.k] - 1; if (more > 0) c += DRAWN * (0.35 + l.s) * more * more; } return c;
  };
  /** WHAT IS WRONG WITH CARD i, and with whatever touches it. Past `most` it is of no interest how much */
  function share(i, most = Infinity) {
    let c = away(i); const moves = !next || next.free[i]; for (let j = 0; j < n; j++) if (j !== i) c += tight(i, j) + (moves ? close(i, j) : 0); spent.steps += n; if (c > most) return c;
    for (const l of lines) if (l.i !== i && l.j !== i && behind(l, i)) c += BEHIND * (0.5 + l.s); spent.steps += lines.length; if (c > most) return c;
    for (const l of own[i]) { let k = 0; for (let m = 0; m < n; m++) if (behind(l, m)) k++; spent.steps += n; c += k * BEHIND * (0.5 + l.s) + l.s * Math.hypot(x[l.i] - x[l.j], y[l.i] - y[l.j]) * LONG; if (c > most) return c; }
    for (const a of lone) { if (a !== i && only[a] !== i) c += nearer(a, i, dist(a, only[a])); else { const d = dist(a, only[a]); for (let k = 0; k < n; k++) c += nearer(a, k, d); spent.steps += n; } } spent.steps += lone.length; if (c > most) return c;
    for (const l of own[i]) { c += met(l); if (c > most) return c; }
    return c;
  }
  /** …with all of it → { cost, wrong: a card too near, behind a line, or nearer than an only partner } */
  function* whole() {
    let bad = 0, cost = 0; for (let i = 0; i < n; i++) { cost += away(i); for (let j = 0; j < i; j++) { bad += tight(i, j); cost += close(i, j); } }
    for (const l of lines) { for (let k = 0; k < n; k++) if (behind(l, k)) bad += BEHIND * (0.5 + l.s); cost += l.s * Math.hypot(x[l.i] - x[l.j], y[l.i] - y[l.j]) * LONG + met(l) / 2; spent.steps += n; if (due(spent)) yield; } for (const a of lone) { const d = dist(a, only[a]); for (let k = 0; k < n; k++) bad += nearer(a, k, d); }
    spent.steps += n * n + lone.length * n; return { cost: cost + bad, wrong: bad };
  }
  /** would it stand as well at `p`, a little beside */
  const settled = (i, p) => { const xi = x[i], yi = y[i], c = share(i); x[i] = p.x; y[i] = p.y; let as = share(i) <= c + 0.5; for (let j = 0; j < n; j++) if (j !== i && room(i, j) < least(i, j) - 1) as = false; x[i] = xi; y[i] = yi; return as; };
  return { n, x, y, w, h, room, least, share, whole, settled };
}

/** a piece of the work is done: whoever drives it may do something else first. (The first pieces are small ones: a program that has just begun takes ten times as long for a step) */
const due = (spent) => { const has = spent.steps + spent.ways; if (has < spent.due) return false; spent.due = has + Math.min(SLICE, 500 + has / 10); return true; };
/**
 * THE PULL AND THE PUSH, `rounds` times: all push each other away, the more partners the more; each bond draws its two to the length it is to have; two cards that are too near go apart. `x`, `y`: where they stand, in a square.
 * Whoever deals with many ends up with room around it, and whoever deals with one beside that one
 */
function* pull(x, y, { cards, bonds, len, e, F, unit, rounds, spent }) {
  const n = cards.length, sq = Math.sqrt(F.ratio), fx = new Float64Array(n), fy = new Float64Array(n);
  for (let t = 0; t < rounds; t++) {
    if (due(spent)) yield; const most = unit * 0.22 * (1 - t / rounds) ** 1.4 + 0.4; for (let i = 0; i < n; i++) { fx[i] = -x[i] * 0.012; fy[i] = -y[i] * 0.012; }
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const dx = x[i] - x[j], dy = y[i] - y[j], push = (unit * unit * 0.055 * (0.6 + e[i]) * (0.6 + e[j])) / (dx * dx + dy * dy || 1e-4) / 6; fx[i] += dx * push; fy[i] += dy * push; fx[j] -= dx * push; fy[j] -= dy * push;
      const ox = (cards[i].w + cards[j].w) / 2 / sq + F.gap - Math.abs(dx), oy = ((cards[i].h + cards[j].h) / 2 + F.gap) * sq * 0.8 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
      if (ox / F.ratio < oy) { const k = Math.sign(dx || 1) * ox * 0.5; fx[i] += k; fx[j] -= k; } else { const k = Math.sign(dy || 1) * oy * 0.5; fy[i] += k; fy[j] -= k; }
    }
    bonds.forEach((l, k) => { const dx = x[l.j] - x[l.i], dy = y[l.j] - y[l.i], d = Math.sqrt(dx * dx + dy * dy) || 0.01, p = ((d - len[k]) * 0.1 * (0.35 + l.s)) / Math.sqrt(Math.min(e[l.i], e[l.j])) / d; fx[l.i] += dx * p; fy[l.i] += dy * p; fx[l.j] -= dx * p; fy[l.j] -= dy * p; }); spent.steps += (n * (n - 1)) / 2 + bonds.length;
    for (let i = 0; i < n; i++) { const m = Math.sqrt(fx[i] * fx[i] + fy[i] * fy[i]) || 1, k = Math.min(m, most) / m; x[i] += fx[i] * k; y[i] += fy[i] * k; }
  }
}
/** THE SEARCH, till `until` steps are spent: one card is tried elsewhere, or two change places, and what is better stays; while it is hot (`heat`) now and then what is a little worse, so that it comes out of a corner. The best that was seen is kept */
function* search(B, frame, { chance, until, spent, heat = 0, swap = 0, far = 190, free = null }) {
  const { n, x, y, w, h } = B, own = new Float64Array(n), at = new Int32Array(n).fill(-1), from = spent.steps; let moves = 0, now = 0, least = 0, bx = null, by = null;
  const get = (i) => { if (at[i] !== moves) { own[i] = B.share(i); at[i] = moves; } return own[i]; }, into = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v))), put = (i, px, py) => { x[i] = Math.round(into(px, frame.x0 + w[i], frame.x1 - w[i])); y[i] = Math.round(into(py, frame.y0 + h[i], frame.y1 - h[i])); };   // (at whole places, as the picture is handed on: one that was rounded afterwards lost a little of the room beside a line, and the next picture moved a card for it)
  for (let i = 0; i < n; i++) { x[i] = Math.round(x[i]); y[i] = Math.round(y[i]); }
  while (spent.steps < until) {
    if (due(spent)) yield; const q = (spent.steps - from) / (until - from), T = heat * (1 - q) ** 1.5, slack = T ? -T * Math.log(chance() || 1e-9) : 0, i = Math.floor(chance() * n), xi = x[i], yi = y[i];
    if (free && !free[i] && get(i) < STAYS) { spent.steps++; continue; }   // (nothing new, and nothing is gained by moving it)
    if (n > 1 && chance() < swap) {
      let j = Math.floor(chance() * (n - 1)); if (j >= i) j++; const xj = x[j], yj = y[j], was = get(i) + get(j); put(i, xj, yj); put(j, xi, yi); let c = B.share(i, was + slack); if (c <= was + slack) c += B.share(j, was + slack - c);
      if (c <= was + slack) { moves++; now += c - was; } else { x[i] = xi; y[i] = yi; x[j] = xj; y[j] = yj; }
    } else {
      const go = far * (1 - q) + 10, was = get(i); put(i, xi + (chance() - 0.5) * 2 * go, yi + (chance() - 0.5) * 1.4 * go); const c = B.share(i, was + slack);
      if (c <= was + slack) { moves++; own[i] = c; at[i] = moves; now += c - was; } else { x[i] = xi; y[i] = yi; }
    }
    if (heat && now < least - 1e-6) { least = now; bx = x.slice(); by = y.slice(); }
  }
  if (bx) { x.set(bx); y.set(by); }
}
/** NO CARD ON ANOTHER, whatever the search has left: two that are nearer than they may be (`least`) go apart, each by half, the shorter way; and cards that keep pushing each other round in a ring are drawn out from their middle, which ends */
function* clear(B, spent) {
  const { n, x, y, w, h, least } = B, pairs = (n * (n - 1)) / 2;
  for (let t = 0; t < 60; t++) {
    let any = false; spent.steps += pairs; if (due(spent)) yield;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const near = least(i, j), ox = w[i] + w[j] + near - Math.abs(x[i] - x[j]), oy = h[i] + h[j] + near - Math.abs(y[i] - y[j]); if (ox <= 0.02 || oy <= 0.02) continue; any = true; if (ox < oy) { const s = ((x[i] >= x[j] ? 1 : -1) * ox) / 2; x[i] += s; x[j] -= s; } else { const s = ((y[i] >= y[j] ? 1 : -1) * oy) / 2; y[i] += s; y[j] -= s; } }
    if (!any) return;
  }
  for (let i = 0; i < n; i++) { x[i] += i * 0.01; y[i] += i * 0.013; } const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  for (let t = 0; t < 400; t++) { let free = true; for (let i = 0; i < n && free; i++) for (let j = 0; j < i; j++) if (B.room(i, j) < least(i, j) - 0.03) { free = false; break; } spent.steps += pairs; if (free) return; if (due(spent)) yield; for (let i = 0; i < n; i++) { x[i] = mx + (x[i] - mx) * 1.1; y[i] = my + (y[i] - my) * 1.1; } }
}

/** WHO HAS SOMETHING NEW since the picture before: whoever comes, and the two ends of a line that comes or is louder by more than LOUDER than when they were last placed by it. A line to one that comes is new to that one alone. Whoever left, a line
 *  that went and one that is quieter are new to nobody: nobody is drawn anywhere by them. `had`: who was on it; `before`: pairOf → how loud */
function newsOf(here, bonds, had, before) {
  const news = new Set(here.filter((k) => !had.has(k)));
  for (const l of bonds) { const a = here[l.i], b = here[l.j], was = before.get(pairOf(a, b)); if (l.line && had.has(a) && had.has(b) && (was === undefined || l.s > was + LOUDER)) news.add(a).add(b); }
  return news;
}
/** ON ITS WAY: whoever has a `goal` goes there, no further than STRIDE but where it has to pass over somebody, and never onto a card that stands; one that comes stands there at once, or as near to it as there is room yet. Where nobody can go for the others, all go the whole way: at their goals
 *  nobody is in anybody's way → { P, short: is somebody not there yet } */
function walk(cards, at, goal, comes) {
  const P = goal.map((g, i) => ({ ...(comes[i] ? g : at[i]) })), here = comes.map((c) => !c), gapTo = (i, p, j) => Math.max(Math.abs(p.x - P[j].x) - (cards[i].w + cards[j].w) / 2, Math.abs(p.y - P[j].y) - (cards[i].h + cards[j].h) / 2), free = (i, p) => cards.every((_, j) => j === i || !here[j] || gapTo(i, p, j) >= 6);
  const left = (i) => Math.hypot(goal[i].x - P[i].x, goal[i].y - P[i].y); let went = false;
  P.forEach((a, i) => {
    const d = left(i), way = Math.atan2(goal[i].y - a.y, goal[i].x - a.x); if (comes[i] || !d) return; if (d <= STRIDE && free(i, goal[i])) { P[i] = { ...goal[i] }; went = true; return; }
    for (const by of [0, 0.5, -0.5, 1, -1]) for (const s of [1, 0.7, 0.4]) { const go = Math.min(d, STRIDE) * s, p = { x: a.x + Math.cos(way + by) * go, y: a.y + Math.sin(way + by) * go }; if (free(i, p) && Math.hypot(goal[i].x - p.x, goal[i].y - p.y) < d - 10) { P[i] = p; went = true; return; } }   // (past who stands in the way, but always nearer)
    for (let go = STRIDE + 20; go < d; go += 20) { const p = { x: a.x + Math.cos(way) * go, y: a.y + Math.sin(way) * go }; if (free(i, p)) { P[i] = p; went = true; return; } }   // (…and over it where there is no other way)
  });
  P.forEach((g, i) => { if (!comes[i]) return; went = true; for (let r = 0; r < 600 && !free(i, P[i]); r += 4) P[i] = { x: g.x + Math.cos(r * 0.7) * r, y: g.y + Math.sin(r * 0.7) * r }; here[i] = true; });
  const over = P.some((_, i) => left(i) > 0); return over && !went ? { P: goal.map((g) => ({ ...g })), short: false } : { P, short: over };
}

/**
 * WHERE EACH STANDS, a piece at a time: a generator, whose value at the end is the picture. `here`; `sizes`: { key: { w, h } } (cardOf); `lines` (linesOf); `beside`: { key: key }, whoever opened it; `lead`; `form`: 'wide' | 'tall'; `was`: { at, goal, drawn, rest } of the picture before,
 * null for the first one; `rest`: where those stood who are not on it now, for one of them that comes back
 * → { form, box: { x, y, w, h }, at: { key: { x, y, w, h } }, goal: { key: { x, y } } | null, drawn: [[a, b, how loud]], roads: [[{ x, y }]] a line, short: somebody goes on in the next one, steps, ways }. The places keep one zero from picture to
 * picture, so whoever did not move has the same ones; `box` is the frame around them all
 */
function* drawing({ here, sizes = {}, lines, beside = {}, lead = null, form = 'wide', was = null }) {
  const n = here.length, F = FORMS[form] || FORMS.wide, spent = { steps: 0, ways: 0, due: 500 }; if (!n) return { form, box: { x: 0, y: 0, w: 0, h: 0 }, at: {}, goal: null, drawn: [], roads: [], short: false, steps: 0, ways: 0 };
  const cards = here.map((k) => sizes[k] || cardOf(k)), bonds = bondsOf(here, lines, beside, lead).map((l, k) => ({ ...l, k })), e = partners(n, bonds), unit = Math.sqrt(F.room), sq = Math.sqrt(F.ratio), len = bonds.map((l) => unit * (0.34 + 0.2 * Math.min(e[l.i], e[l.j])) * (1.2 - 0.35 * l.s));
  const room2 = { sq, least: here.map((_, i) => here.map((__, j) => unit * (0.34 + 0.2 * Math.min(e[i], e[j])))) };   // (as long as a line between the two would be, where little is said)
  const widest = Math.max(...cards.map((c) => c.w)), highest = Math.max(...cards.map((c) => c.h)), W = Math.max(Math.sqrt(F.room * n * F.ratio), n > 1 && form === 'wide' ? 2 * widest + 3 * F.gap : widest + 2 * F.gap), H = Math.max(Math.sqrt((F.room * n) / F.ratio), highest + 2 * F.gap);
  const had = new Set(here.filter((k) => was && was.at[k])), before = new Map(had.size ? was.drawn.map(([a, b, how]) => [pairOf(a, b), how]) : []), news = newsOf(here, bonds, had, before); let P, goal = null, short = false;
  if (!had.size) P = n === 1 ? [{ x: 0, y: 0 }] : yield* first();
  else {
    const at = new Map([...had].map((k) => [k, { x: was.at[k].x, y: was.at[k].y }])), comes = here.map((k) => !had.has(k)), aims = here.map((k) => (was.goal && had.has(k) && was.goal[k]) || at.get(k) || null); let to = aims;
    const between = (i, j) => Math.max(Math.abs(aims[i].x - aims[j].x) - (cards[i].w + cards[j].w) / 2, Math.abs(aims[i].y - aims[j].y) - (cards[i].h + cards[j].h) / 2), crowded = here.filter((k, i) => aims[i] && here.some((_, j) => j !== i && aims[j] && between(i, j) < F.gap / 2)); for (const k of crowded) news.add(k);   // (a card that has grown)
    for (const l of bonds) if (l.led && aims[l.i] && aims[l.j] && between(l.i, l.j) < ARROW - 1) news.add(here[l.i]).add(here[l.j]);   // (…and two that stand too near for the arrow that is between them now)
    if (news.size) to = yield* next(aims, comes); const r = walk(cards, here.map((k, i) => at.get(k) || to[i]), to, comes); P = r.P; short = r.short; if (short) goal = Object.fromEntries(here.map((k, i) => [k, { x: Math.round(to[i].x), y: Math.round(to[i].y) }]));
  }
  const at = Object.fromEntries(here.map((k, i) => [k, { x: Math.round(P[i].x), y: Math.round(P[i].y), w: cards[i].w, h: cards[i].h }])), roads = []; for (const l of lines) { roads.push(spent.ways > WAYS ? [] : road(l.a, l.b, at, spent)); if (due(spent)) yield; }
  // (how loud each line was when the two were last placed by it: as it is now where that was just now, and where it is quieter by as much, so that it may get louder again)
  const drawn = bonds.filter((l) => l.line).map((l) => { const a = here[l.i], b = here[l.j], o = before.get(pairOf(a, b)); return [a, b, o !== undefined && Math.abs(l.s - o) <= LOUDER ? o : Math.round(l.s * 1000) / 1000]; });
  // (a line may go round the outermost card: the picture has room for it)
  const all = [...Object.values(at).flatMap((p) => [{ x: p.x - p.w / 2, y: p.y - p.h / 2 }, { x: p.x + p.w / 2, y: p.y + p.h / 2 }]), ...roads.flat()], x = Math.floor(Math.min(...all.map((p) => p.x))) - EDGE, y = Math.floor(Math.min(...all.map((p) => p.y))) - EDGE;
  return { form, box: { x, y, w: Math.ceil(Math.max(...all.map((p) => p.x))) + EDGE - x, h: Math.ceil(Math.max(...all.map((p) => p.y))) + EDGE - y }, at, goal, drawn, roads, short, steps: spent.steps, ways: spent.ways };

  /** A FIRST ONE: pulled from many beginnings, the best of them searched; and once more from others while something is wrong with it, as long as BUDGET lasts */
  function* first() {
    const many = bonds.filter((l) => l.line).length, look = n * n * 2 + many * (n + Math.min(many, CROSS_MOST)), a2 = (n * (n - 1)) / 2 + bonds.length, rounds = Math.max(20, Math.min(ROUNDS, Math.floor((BUDGET * 0.3) / a2))), one = rounds * a2 + look, tries = n > 24 ? 1 : n > 16 ? 2 : TRIES, all2 = Math.max(BUDGET * 0.3, BUDGET - tries * look - 40 * n * n), each = all2 / tries, starts = Math.max(1, Math.min(24, Math.floor((each * 0.12) / one))), frame = { x0: -W / 2, x1: W / 2, y0: -H / 2, y1: H / 2 }; let best = null;
    for (let t = 0; t < tries && (!best || best.wrong > 0); t++) {
      let from = null;
      for (let s = 1; s <= starts; s++) {
        const chance = chanceOf((t * starts + s) * 7919), x = new Float64Array(n), y = new Float64Array(n); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + chance() * 2, d = unit * (0.5 + chance() * 1.4) * Math.sqrt(n / 13); x[i] = Math.cos(a) * d; y[i] = Math.sin(a) * d; }
        yield* pull(x, y, { cards, bonds, len, e, F, unit, rounds, spent }); fit(x, y); if (due(spent)) yield; const B = board(cards, bonds, F.gap + 1, spent, { room2 }); B.x.set(x); B.y.set(y); const { cost } = yield* B.whole(); if (!from || cost < from.cost) from = { x, y, cost, s };
      }
      const B = board(cards, bonds, F.gap + 1, spent, { home: { x: from.x, y: from.y, W, H }, room2 }); B.x.set(from.x); B.y.set(from.y); yield* search(B, frame, { chance: chanceOf((t * starts + from.s) * 104729), until: Math.min(all2, each * (t + 1)), spent, heat: 2, swap: 0.3 });
      const r = yield* B.whole(); if (!best || r.cost < best.cost) best = { ...r, B };
    }
    yield* clear(best.B, spent); return here.map((_, i) => ({ x: best.B.x[i], y: best.B.y[i] }));
  }
  /** …into its frame: all of it is used, each way for itself within bounds */
  function fit(x, y) {
    const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y); let kx = Math.max(1, W - F.gap - widest) / (x1 - x0 || 1), ky = Math.max(1, H - F.gap - highest) / (y1 - y0 || 1); if (kx > ky * 2.1) kx = ky * 2.1; if (ky > kx * 2.1) ky = kx * 2.1;
    for (let i = 0; i < n; i++) { x[i] = (x[i] - (x0 + x1) / 2) * kx; y[i] = (y[i] - (y0 + y1) / 2) * ky; }
  }
  /** THE NEXT ONE: where whoever has something new is to stand. `aims`: where each stands or is on its way to, null for one that comes. It is searched from there, and to go costs something: so it goes by as much as what is new is worth */
  function* next(aims, comes) {
    const known = here.flatMap((_, i) => (aims[i] ? [i] : [])), cx = known.reduce((a, i) => a + aims[i].x, 0) / known.length, cy = known.reduce((a, i) => a + aims[i].y, 0) / known.length, stand = known.slice(), free = here.map((k) => news.has(k));
    const ends = here.map((_, i) => bonds.filter((l) => l.i === i || l.j === i).sort((a, b) => b.s - a.s).map((l) => (l.i === i ? l.j : l.i))), to = spread(aims, cx, cy), back = new Set(); for (let i = 0; i < n; i++) if (!to[i]) { to[i] = placeFor(i, to, ends[i], stand, { x: cx, y: cy }); stand.push(i); if (to[i].back) { back.add(i); free[i] = false; } }
    // (a line that is new is to be as long as it says; any other may be as long as it is, and so may those of one that is back where it stood)
    const want = bonds.map((l, k) => { const o = before.get(pairOf(here[l.i], here[l.j])), is = Math.hypot((to[l.i].x - to[l.j].x) / sq, (to[l.i].y - to[l.j].y) * sq), as = len[k]; return l.line && !back.has(l.i) && !back.has(l.j) && (o === undefined || l.s > o + LOUDER) ? as : Math.max(as, is); });
    // (…and two that stood already as near as they do)
    const square = (i, j) => Math.hypot((to[i].x - to[j].x) / sq, (to[i].y - to[j].y) * sq), near = { sq, least: room2.least.map((l, i) => l.map((as, j) => (i !== j && aims[i] && aims[j] ? Math.max(1, Math.min(as, square(i, j))) : as))) };
    const B = board(cards, bonds, F.gap + 1, spent, { next: { x: to.map((p) => p.x), y: to.map((p) => p.y), free, want, unit }, room2: near }); to.forEach((p, i) => { B.x[i] = p.x; B.y[i] = p.y; });
    const xs = to.flatMap((p, i) => [p.x - cards[i].w / 2, p.x + cards[i].w / 2]), ys = to.flatMap((p, i) => [p.y - cards[i].h / 2, p.y + cards[i].h / 2]), frame = { x0: Math.min(...xs, cx - W / 2), x1: Math.max(...xs, cx + W / 2), y0: Math.min(...ys, cy - H / 2), y1: Math.max(...ys, cy + H / 2) };
    yield* search(B, frame, { chance: chanceOf(n * 7919 + bonds.length), until: spent.steps + NEXT, spent, far: 300, free }); yield* clear(B, spent);
    return to.map((q, i) => { const p = aims[i] && Math.hypot(aims[i].x - q.x, aims[i].y - q.y) < 1 ? aims[i] : q; return Math.hypot(B.x[i] - p.x, B.y[i] - p.y) < (B.settled(i, p) ? STILL : 0.02) ? { x: p.x, y: p.y } : { x: B.x[i], y: B.y[i] }; });
  }
  /** WHERE SOMEBODY COMES the others give way: all of them, each by as much as it is out from the middle, so nobody changes sides; no further than STRIDE, and no more than the frame of so many is large. (Not for one that is back: its place is there still) */
  function spread(aims, cx, cy) {
    const stand = aims.flatMap((p, i) => (p ? [i] : [])); if (stand.length < 2 || !here.some((k, i) => !aims[i] && !(was.rest && was.rest[k]))) return aims.map((p) => p && { ...p });
    const by = (k, size, full) => { const far2 = Math.max(...stand.map((i) => Math.abs(aims[i][k] - (k === 'x' ? cx : cy)))) || 1, has = Math.max(...stand.map((i) => aims[i][k] + cards[i][size] / 2)) - Math.min(...stand.map((i) => aims[i][k] - cards[i][size] / 2)); return Math.max(1, Math.min(1 + STRIDE / far2, (full * 0.9) / has)); }, kx = by('x', 'w', W), ky = by('y', 'h', H); if (kx < 1.02 && ky < 1.02) return aims.map((p) => p && { ...p });
    return aims.map((p) => p && { x: cx + (p.x - cx) * kx, y: cy + (p.y - cy) * ky });
  }
  /** a place for one that was not there: where it stood before, else beside whom it deals with most, where there is most room and it is nearest */
  function placeFor(i, to, ends, stand, mid) {
    const near = (p) => Math.min(...stand.map((j) => Math.max(Math.abs(p.x - to[j].x) - (cards[i].w + cards[j].w) / 2, Math.abs(p.y - to[j].y) - (cards[i].h + cards[j].h) / 2))), rest = was.rest && was.rest[here[i]]; if (rest && near(rest) >= F.gap - 1) return { x: rest.x, y: rest.y, back: true };
    const b = ends.find((j) => to[j]), by = b === undefined ? mid : to[b], hw = b === undefined ? 0 : cards[b].w / 2, hh = b === undefined ? 0 : cards[b].h / 2; let best = null;
    for (const out of [1, 1.6, 2.4, 3.6]) { for (let q = 0; q < 16; q++) { const a = (q / 16) * 2 * Math.PI, p = { x: by.x + Math.cos(a) * (hw + cards[i].w / 2 + F.gap) * out, y: by.y + Math.sin(a) * (hh + cards[i].h / 2 + F.gap) * out * 1.1 }, room = Math.min(near(p), F.gap); spent.steps += stand.length; const good = room - Math.hypot((p.x - mid.x) / W, (p.y - mid.y) / H) * 4; if (!best || good > best.good) best = { x: p.x, y: p.y, good, room }; } if (best.room >= F.gap - 1) break; }
    return { x: best.x, y: best.y };
  }
}
/** …all of it at once */
function layout(o) { const g = drawing(o); for (;;) { const r = g.next(); if (r.done) return r.value; } }

/**
 * WHERE THE PICTURE STANDS IN ITS WINDOW, one direction at a time (the page asks it for both). `x`, `w`: the frame in the picture's own places; `view`: how much of it the window shows; `pos`: where the picture's zero stands on the screen now, drawn as
 * large as `z` (null: nobody has seen it yet); `to`: as large as it is drawn from now on; `mid`: what a first one has in the middle where not all of it fits; `see`: [from, to] that has to be on the screen
 * → { pos, off, scroll }: `off` = the frame's own place where it is smaller than the window, `scroll` = how far it is moved where it is larger. Whoever did not move stays where it is on the screen, as far as the window goes
 */
function inView({ x, w, view, pos = null, z = 1, to = z, mid = x + w / 2, see = null }) {
  const L = w * to; let s = pos === null ? (L <= view ? (view - L) / 2 : view / 2 - (mid - x) * to) : (z === to ? pos : view / 2 - ((view / 2 - pos) / z) * to) + x * to;   // the frame's edge on the screen
  if (see) { const a = s + (see[0] - x) * to, b = s + (see[1] - x) * to; if (a < ROUND) s += ROUND - a; else if (b > view - ROUND) s -= Math.min(b - view + ROUND, a - ROUND); }
  s = L <= view ? Math.max(0, Math.min(view - L, s)) : Math.max(view - L, Math.min(0, s)); return { pos: s - x * to, off: Math.max(0, s), scroll: Math.max(0, -s) };
}

/**
 * WHAT HAS TO BE ON THE SCREEN once a card was pressed: the card with its partners where the window has room for all of them, drawn as large as `zoom`, else that card alone; one direction at a time, for the panel beside takes room in one alone.
 * `own`, `more`: cards, { x, y, w, h }; `view`: { x, y }, what the window shows → { x: [from, to], y: [from, to] }, as inView takes it in `see`
 */
function spotOf(own, more, zoom, view) {
  const span = (l, x, w) => [Math.min(...l.map((p) => p[x] - p[w] / 2)), Math.max(...l.map((p) => p[x] + p[w] / 2))];
  return Object.fromEntries([['x', 'w'], ['y', 'h']].map(([x, w]) => { const all = span(own.concat(more), x, w); return [x, (all[1] - all[0]) * zoom + 2 * ROUND <= view[x] ? all : span(own, x, w)]; }));
}

/**
 * THE FIRST LOOK SHOWS THE WHOLE TEAM (主开发 r19010), for whoever sees a part does not know that it is one. As large as it can be with everybody in it, LARGE at the most, down to SMALL; there the room around the picture gives way before a card does. Where that is not
 * enough it is `whole: false`: it opens on whoever leads. `box`: the frame; `view`: { w, h }, what the window shows → { whole, zoom }
 */
function firstLook(box, view) {
  const fit = (edge) => Math.min(view.w / Math.max(1, box.w - 2 * edge), view.h / Math.max(1, box.h - 2 * edge)), z = Math.min(LARGE, fit(0));
  return z >= SMALL ? { whole: true, zoom: z } : fit(EDGE) >= SMALL ? { whole: true, zoom: SMALL } : { whole: false, zoom: READ };
}

/** IN WHICH FORM A PAGE ASKS FOR IT: `view` { w, h }, what its window shows; `was`: the form that it has, which it keeps while the other would be no gain to speak of */
const formOf = (view, was = null) => { const r = view.w / Math.max(1, view.h); return r > (was === 'wide' ? 1.15 : 1.35) || (!was && r > 1.25) ? 'wide' : 'tall'; };

/** WHAT THE PAGE SAYS WHERE NOBODY DEALS WITH ANYBODY YET: 'lead' (whoever leads is here alone) · 'nobody' · 'stopped' (nobody leads, and none of them runs) · null: there is a picture, also of one member that nobody leads. `n` = who stands on it, `away` = who is of the team and stopped */
const few = (n, led, away = 0) => (led ? (n + away < 2 ? 'lead' : null) : n ? null : away ? 'stopped' : 'nobody');
/** HOW A LINE IS DRAWN, as the path of an SVG: it goes round its bends in a curve, so that the eye stays on it */
const TURN = 28, num = (v) => Math.round(v * 10) / 10;
function drawnAs(way) {
  let d = `M${num(way[0].x)} ${num(way[0].y)}`;
  for (let i = 1; i < way.length - 1; i++) {
    const [a, p, b] = [way[i - 1], way[i], way[i + 1]], la = Math.hypot(a.x - p.x, a.y - p.y) || 1, lb = Math.hypot(b.x - p.x, b.y - p.y) || 1, ta = Math.min(TURN, la / 2) / la, tb = Math.min(TURN, lb / 2) / lb;
    d += `L${num(p.x + (a.x - p.x) * ta)} ${num(p.y + (a.y - p.y) * ta)}Q${num(p.x)} ${num(p.y)} ${num(p.x + (b.x - p.x) * tb)} ${num(p.y + (b.y - p.y) * tb)}`;
  }
  const z = way[way.length - 1]; return `${d}L${num(z.x)} ${num(z.y)}`;
}
/** where the way from p, which lies on the card `c`, to q leaves that card, and `m` further on */
function leaves(p, q, c, m = 4) {
  const dx = q.x - p.x, dy = q.y - p.y, by = (d, at, mid, half) => (d ? Math.max(0, (Math.sign(d) * (half + m) + mid - at) / d) : Infinity), z = Math.min(by(dx, p.x, c.x, c.w / 2), by(dy, p.y, c.y, c.h / 2)); return z === Infinity ? { ...p } : { x: p.x + dx * z, y: p.y + dy * z };
}
/** a line `by` beside another one, bend for bend */
const beside = (way, by) => way.map((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], n = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: p.x - ((b.y - a.y) / n) * by, y: p.y + ((b.x - a.x) / n) * by }; });

/**
 * WHEN A PAGE ASKS FOR IT. One question at a time; a burst of news is one; what came while nobody saw the chart is asked for once it is seen again. `ask()` asks → does the picture go on from the one that came: then it is asked for again, after
 * as long as a burst takes; `seen()`: is it on the screen; `later(fn)`: does that after that while → the way to take it back
 * → { read(): asks now, heard(): something moved, wakes(): it may be seen again, shown(on): its tab is there or was left }
 */
function asker({ ask, seen, later }) {
  let on = false, back = null, asks = false, owed = false; const stop = () => { if (back) back(); back = null; };
  const heard = () => { if (!on || back) return; if (!seen()) { owed = true; return; } back = later(() => { back = null; if (seen()) read(); else owed = true; }); };
  async function read() { stop(); if (asks) { owed = true; return; } asks = true; owed = false; let more = false; try { more = await ask(); } finally { asks = false; } if (more || owed) heard(); }
  return { read, heard, wakes() { if (on && owed && !asks && !back && seen()) read(); }, shown(yes) { if (on === yes) return; on = yes; if (on) read(); else stop(); } };
}

module.exports = { FORMS, EDGE, BUDGET, SLICE, WAYS, STRIDE, LEAST, ARROWS, spotOf, linesOf, loudest, loud, nameOn, cardOf, boxOf, bondsOf, partners, drawing, layout, road, hits, formOf, inView, firstLook, few, leaves, beside, drawnAs, asker };
