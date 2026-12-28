'use strict';
// THE CHART OF A TEAM: which lines it has, where each card stands, and which way a line goes round a card (row B-5418; 主开发 r18278 after the owner's picture, lane bl-design). PURE (CJS), imports nothing.
//
// THE HUB LAYS IT OUT ONCE AND HANDS THE PLACES ON (src/server/team-chart.js), so all pages show one picture; the page draws what it is given and asks `road` alone, while its cards move.
//   NOBODY STANDS ABOVE ANYBODY. Each pair has a wished distance, short where the two talk much; the picture is the one that keeps these best without a card on another.
//   WHO MANAGES WHOM IS AN ARROW, and not every one: the lead may do all of it to everybody, so its arrow goes to whom it writes with, and to whom nobody else manages by name; a right over the whole team is a mark on the card of
//   whoever has it, and an arrow only where the two have a line all the same. Word for word, the lead would have a line to each and pull all of them close.
//   IT STAYS CALM. The next picture begins at the places that stand, and whoever has nothing new keeps its place, but to make room: new is one that comes, a line that comes or goes, and one that is to be shorter or longer by more
//   than NEWS of what it was when the two were last placed by it, so that many small steps count as well (`drawn` goes from picture to picture). Whoever has something new is drawn no further than STRIDE in one of them, and goes on in
//   the next: `short` says that somebody has not come all the way, and whoever keeps the picture lays the next one from it, though nothing else is new. Where all of it would be less than STILL nothing moves, and that is all the way. Only a team that was never drawn is laid out from many beginnings, the best of them kept and settled.
//   WHAT IT COSTS IS COUNTED IN STEPS (one pair of cards looked at once), never in time: BUDGET is all that a picture may take, and WAYS what the lines may that are led round cards; past that they go straight.
//   An agent opens fifty members at the most. By hand there may be more: past MANY the way over others is not worked out (it is the third power), and a picture takes more than BUDGET, but never that.
const W = 148, H = 58;                    // a card
const GAP_X = 26, GAP_Y = 32;             // what is left free between two of them, beside or below each other
const EDGE = 24, ROUND = 10;              // …around the whole picture, and between a card and a line that goes round it
const NEAR = 140, TALK = 190, MANAGED = 315, APART = 430;   // the wished distances: next to each other for those who talk most, a right alone, nothing at all
const WIDE = 1.3;                         // a picture is wider than it is high
const BUDGET = 1000000, STARTS = 60, ROUNDS = 120, ON = 80, STRIDE = 90, STILL = 8, NEWS = 1 / 7, MANY = 100;
const SMALL = 0.6, READ = 0.8;            // no picture that shows everybody is drawn smaller than SMALL of its size; READ: where it does not show them all, so large that it is read with ease
const WAYS = 400000, ROUND_MOST = 12, CROSS_MOST = 300;   // …steps for the lines; so many cards one line is led round; crossings are counted among so many lines
/** the rights that are had over somebody and show as an arrow: the others change nothing about whom they are over */
const ARROWS = Object.freeze(['end', 'set', 'give', 'context']);

/**
 * THE LINES. `here`: everybody of the team; `lead`; `rights`: { key: [{ act, whole, now: [keys] }] }, what each member has and whom it reaches now (src/team-rights.js rowsOf); `pairs`: [{ a, b, weight }], who wrote to whom
 * (src/team-talk.js pairsOf) → { lines: [{ a, b, weight, ab, ba }], whole: [keys] }: `ab` = a manages b, `whole` = whoever manages the whole team
 */
function linesOf({ here, lead = null, rights = {}, pairs = [] }) {
  const over = new Map(), whole = new Set(), add = (a, b) => { if (!over.has(a)) over.set(a, new Set()); over.get(a).add(b); };
  for (const a of here) if (a !== lead) for (const r of rights[a] || []) if (ARROWS.includes(r.act)) { if (r.whole) whole.add(a); else for (const b of r.now) if (b !== a && b !== lead && here.includes(b)) add(a, b); }
  const managed = (b) => [...over].some(([a, set]) => a !== b && set.has(b)), talk = new Map(pairs.map((p) => [[p.a, p.b].sort().join(' '), Number(p.weight) || 0]));
  const lines = []; for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) {
    const a = here[j], b = here[i], weight = talk.get([a, b].sort().join(' ')) || 0, by = (x, y) => (x === lead ? weight >= 1 || !managed(y) : !!over.get(x) && over.get(x).has(y)), ab = by(a, b), ba = by(b, a), all = (x, y) => whole.has(x) && y !== lead;
    if (ab || ba || weight >= 1) lines.push({ a, b, weight, ab: ab || all(a, b), ba: ba || all(b, a) });
  }
  return { lines, whole: here.filter((k) => whole.has(k)) };
}

/** does the way from p to q pass behind the card that stands at c, or closer to it than a line may */
function hits(p, q, c, m = ROUND - 1) {
  let from = 0, to = 1; const dx = q.x - p.x, dy = q.y - p.y;
  for (const [d, o, half] of [[dx, p.x - c.x, W / 2 + m], [dy, p.y - c.y, H / 2 + m]]) {
    if (!d) { if (Math.abs(o) >= half) return false; continue; }
    const s = (-half - o) / d, e = (half - o) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); if (from >= to) return false;
  }
  return true;
}
/** the shortest way from p to q past the cards that stand at `cards`: by their corners */
function past(p, q, cards, spent) {
  const x = W / 2 + ROUND, y = H / 2 + ROUND, at = [p, q, ...cards.flatMap((c) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: c.x + i * x, y: c.y + j * y })))];
  const far = at.map(() => Infinity), from = at.map(() => -1), left = new Set(at.keys()); far[0] = 0;
  while (left.size) {
    let n = -1; for (const i of left) if (n < 0 || far[i] < far[n]) n = i; if (n === 1 || far[n] === Infinity) break; left.delete(n);
    for (const i of left) { const d = far[n] + Math.hypot(at[i].x - at[n].x, at[i].y - at[n].y); if (d >= far[i]) continue; spent.ways += cards.length; if (!cards.some((c) => hits(at[n], at[i], c))) { far[i] = d; from[i] = n; } }
  }
  const way = []; for (let i = from[1]; i > 0; i = from[i]) way.unshift(at[i]); return way;
}
/** THE BENDS OF THE LINE from the card `a` to the card `b`, [] where it goes straight: it passes behind nobody, but where that would lead it round more than ROUND_MOST. `at`: { key: { x, y } }, the middle of each card; `spent.ways`: what it took */
function road(a, b, at, spent = { ways: 0 }) {
  const others = Object.keys(at).filter((k) => k !== a && k !== b), round = new Set(); let way = [];
  for (;;) {
    const all = [at[a], ...way, at[b]]; spent.ways += others.length; const more = others.filter((k) => !round.has(k) && all.some((p, i) => i > 0 && hits(all[i - 1], p, at[k]))); if (!more.length) return way.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    for (const k of more) round.add(k); if (round.size > ROUND_MOST) return []; way = past(at[a], at[b], [...round].map((k) => at[k]), spent);
  }
}

/** how long a line is to be, in a team of up to seven: the more the two write to each other the shorter */
const long = (l) => (l.weight >= 1 ? NEAR + TALK / (1 + l.weight / 8) : MANAGED), pairOf = (a, b) => [a, b].sort().join(' ');
/** WHO HAS SOMETHING NEW since the picture before. `had`: who was on it; `before`: its lines, pairOf → [a, b, how long]. A line to one that comes is new to that one alone, and whoever left is new to nobody */
function newsOf(here, lines, had, before) {
  const news = new Set(here.filter((k) => !had.includes(k))), both = (a, b) => { if (had.includes(a) && had.includes(b)) news.add(a).add(b); }, now = new Set();
  for (const l of lines) { const k = pairOf(l.a, l.b), o = before.get(k); now.add(k); if (!o || Math.abs(long(l) - o[2]) > o[2] * NEWS) both(l.a, l.b); }
  for (const [k, [a, b]] of before) if (!now.has(k)) both(a, b);
  return news;
}

/** how far each two of them would like to stand from each other: as long as their line, or the way over others; past MANY their line alone, or APART */
function wished(ids, lines, spent) {
  const n = ids.length, ix = new Map(ids.map((k, i) => [k, i])), close = Math.max(0.72, Math.min(1, Math.sqrt(7 / n))), D = ids.map((_, i) => ids.map((__, j) => (i === j ? 0 : Infinity)));
  for (const l of lines) { const i = ix.get(l.a), j = ix.get(l.b); D[i][j] = D[j][i] = long(l) * close; }
  spent.steps += n <= MANY ? n ** 3 : n ** 2;
  if (n <= MANY) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (k !== i && k !== j) D[i][j] = Math.min(D[i][j], (D[i][k] + D[k][j]) * 0.92);
  return D.map((row) => row.map((d) => (d === Infinity ? APART * close : d)));
}
/** two cards on each other go apart, each by half, the shorter way → was there any */
function apart(P, spent) {
  let any = false; spent.steps += (P.length * (P.length - 1)) / 2;
  for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) {
    const p = P[i], q = P[j], x = W + GAP_X - Math.abs(p.x - q.x), y = H + GAP_Y - Math.abs(p.y - q.y); if (x <= 0.01 || y <= 0.01) continue; any = true;
    if (x < y * 2) { const s = ((p.x >= q.x ? 1 : -1) * x) / 2; p.x += s; q.x -= s; } else { const s = ((p.y >= q.y ? 1 : -1) * y) / 2; p.y += s; q.y -= s; }
  }
  return any;
}
/** …until there is none. Cards that keep pushing each other round in a ring are drawn out from their middle, which ends: no two of them stand at one spot */
function clear(P, spent) {
  for (let k = 0; k < 40; k++) if (!apart(P, spent)) return P;
  P.forEach((p, i) => { p.x += i * 0.01; p.y += i * 0.013; }); const mx = P.reduce((n, p) => n + p.x, 0) / P.length, my = P.reduce((n, p) => n + p.y, 0) / P.length;
  for (let k = 0; k < 400; k++) { const free = P.every((p, i) => P.every((q, j) => j >= i || Math.abs(p.x - q.x) >= W + GAP_X - 0.02 || Math.abs(p.y - q.y) >= H + GAP_Y - 0.02)); if (free) return P; spent.steps += (P.length * (P.length - 1)) / 2; for (const p of P) { p.x = mx + (p.x - mx) * 1.1; p.y = my + (p.y - my) * 1.1; } }
  return P;
}
/** `rounds` times each goes half the way to where the others would have it, the near ones first, or back to where it stood, where `free` says that it has nothing new. Half: all go at once, and two that went the whole way would change sides for ever */
function pull(P, D, rounds, spent, free = () => true) {
  let at = P; const n = P.length;
  for (let k = 0; k < rounds; k++) {
    at = at.map((p, i) => { if (!free(i)) return { x: (p.x + P[i].x) / 2, y: (p.y + P[i].y) / 2 }; let x = 0, y = 0, w = 0; at.forEach((q, j) => { if (i === j) return; const dx = p.x - q.x, dy = (p.y - q.y) * WIDE, d = Math.hypot(dx, dy) || 1, z = 1 / (D[i][j] * D[i][j]); x += z * (q.x + (dx / d) * D[i][j]); y += z * (q.y + ((dy / d) * D[i][j]) / WIDE); w += z; }); return w ? { x: (p.x + x / w) / 2, y: (p.y + y / w) / 2 } : p; });
    apart(at, spent); spent.steps += (n * (n - 1)) / 2;
  }
  return at;
}
/** what is wrong with a picture: distances that are not as wished, lines that cross, a line behind a card */
function wrong(P, D, ends) {
  let c = 0; const side = (a, b, p) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) c += ((Math.hypot(P[i].x - P[j].x, (P[i].y - P[j].y) * WIDE) - D[i][j]) / D[i][j]) ** 2;
  ends.forEach(([a, b], i) => {
    if (ends.length <= CROSS_MOST) for (let j = 0; j < i; j++) { const [e, f] = ends[j]; if (a !== e && a !== f && b !== e && b !== f && side(P[a], P[b], P[e]) !== side(P[a], P[b], P[f]) && side(P[e], P[f], P[a]) !== side(P[e], P[f], P[b])) c += 3; }
    P.forEach((p, k) => { if (k !== a && k !== b && hits(P[a], P[b], p, 5)) c += 6; });
  });
  return c;
}
/** a place for one that was not there, beside `beside`: where it is furthest from all others */
function placeFor(beside, taken) {
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]].map(([x, y]) => ({ x: beside.x + x * 260, y: beside.y + y * 170 }));
  const free = (s) => Math.min(...taken.map((p) => Math.hypot(p.x - s.x, (p.y - s.y) * WIDE))); return spots.reduce((best, s) => (free(s) > free(best) + 1 ? s : best));
}

/**
 * WHERE EACH STANDS. `here`; `lines` (linesOf); `beside`: { key: key }, next to whom one that is new comes up (whoever opened it); `was`: { at, drawn } of the picture before, null for the first one
 * → { box: { x, y, w, h }, at: { key: { x, y } }, drawn: [[a, b, how long]], roads: [[{ x, y }]] a line, short: somebody goes on in the next one, steps, ways }. The places keep one zero from picture to picture, so whoever did not move has the same ones; `box` is the frame around them all
 */
function layout({ here, lines, beside = {}, lead = null, was = null }) {
  const n = here.length, spent = { steps: 0, ways: 0 }; if (!n) return { box: { x: 0, y: 0, w: 0, h: 0 }, at: {}, drawn: [], roads: [], short: false, steps: 0, ways: 0 };
  const ix = new Map(here.map((k, i) => [k, i])), ends = lines.map((l) => [ix.get(l.a), ix.get(l.b)]), had = here.filter((k) => was && was.at[k]), before = new Map(had.length ? was.drawn.map((o) => [pairOf(o[0], o[1]), o]) : []), news = newsOf(here, lines, had, before), short = new Set(); let P;   // `short`: whoever has not come all the way yet
  if (n === 1) P = [had.length ? { ...was.at[here[0]] } : { x: 0, y: 0 }];
  else if (had.length) {
    const at = new Map(had.map((k) => [k, { ...was.at[k] }])); for (const k of here) if (!at.has(k)) at.set(k, placeFor(at.get(beside[k]) || at.get(lead) || at.get(had[0]), [...at.values()]));
    const from = here.map((k) => ({ ...at.get(k) })), to = news.size ? pull(from, wished(here, lines, spent), ON, spent, (i) => news.has(here[i])) : from;
    P = clear(to.map((p, i) => { const f = from[i], d = Math.hypot(p.x - f.x, p.y - f.y); if (d <= STRIDE || !had.includes(here[i])) return { ...p }; short.add(here[i]); return { x: f.x + ((p.x - f.x) * STRIDE) / d, y: f.y + ((p.y - f.y) * STRIDE) / d }; }), spent);
    if (had.length === n && P.every((p, i) => Math.hypot(p.x - from[i].x, p.y - from[i].y) < STILL)) { P = from; short.clear(); }
  } else {
    // (a round looks at each pair twice: where it would go, and whether two lie on each other. A third of it all is kept for the best one, which is settled once more)
    const D = wished(here, lines, spent), one = n * (n - 1), look = one / 2 + (ends.length <= CROSS_MOST ? (ends.length * (ends.length - 1)) / 2 : 0) + ends.length * n, left = Math.max(0, BUDGET - spent.steps) * 0.6, rounds = Math.max(20, Math.min(ROUNDS, Math.floor((left - look) / one))), each = one * rounds + look, starts = Math.max(1, Math.min(STARTS, Math.floor(left / each))), R = 90 + 22 * n; let best = Infinity;
    for (let s = 0; s < starts; s++) {
      const p = pull(here.map((_, i) => ({ x: Math.cos(i * 2.399 + s) * R * (0.4 + 0.1 * ((i * 7 + s) % 9)), y: (Math.sin(i * 2.399 + s * 1.7) * R * (0.4 + 0.1 * ((i * 5 + s) % 9))) / WIDE })), D, rounds, spent), c = wrong(p, D, ends);
      spent.steps += look; if (c < best) { best = c; P = p; }
    }
    P = clear(pull(P, D, Math.min(ROUNDS * 2, Math.max(0, Math.floor((BUDGET - spent.steps - 40 * one) / one))), spent), spent);
  }
  const at = Object.fromEntries(here.map((k, i) => [k, { x: Math.round(P[i].x), y: Math.round(P[i].y) }])), roads = lines.map((l) => (spent.ways > WAYS ? [] : road(l.a, l.b, at, spent)));
  // (by how long a line the two were placed: as it is now where one of them had something new and both came all the way, else as before. So is one that went, until both are where they stand without it)
  const own = new Set(lines.map((l) => pairOf(l.a, l.b))), went = [...before.values()].filter(([a, b]) => !own.has(pairOf(a, b)) && ix.has(a) && ix.has(b) && (short.has(a) || short.has(b)));
  const drawn = went.concat(lines.flatMap((l) => { const o = before.get(pairOf(l.a, l.b)); return (news.has(l.a) || news.has(l.b)) && !short.has(l.a) && !short.has(l.b) ? [[l.a, l.b, long(l)]] : o ? [[l.a, l.b, o[2]]] : []; }));
  // (a line may go round the outermost card: the picture has room for it)
  const all = [...Object.values(at).flatMap((p) => [{ x: p.x - W / 2, y: p.y - H / 2 }, { x: p.x + W / 2, y: p.y + H / 2 }]), ...roads.flat()];
  const x = Math.min(...all.map((p) => p.x)) - EDGE, y = Math.min(...all.map((p) => p.y)) - EDGE; return { box: { x, y, w: Math.max(...all.map((p) => p.x)) + EDGE - x, h: Math.max(...all.map((p) => p.y)) + EDGE - y }, at, drawn, roads, short: short.size > 0, steps: spent.steps, ways: spent.ways };
}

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
 * THE FIRST LOOK SHOWS THE WHOLE TEAM (主开发 r19010), for whoever sees a part does not know that it is one. As large as it can be with everybody in it, down to SMALL; there the room around the picture gives way before a card does. Where that is not
 * enough it is `whole: false`: it opens on whoever leads. `box`: the frame; `view`: { w, h }, what the window shows → { whole, zoom }
 */
function firstLook(box, view) {
  const fit = (edge) => Math.min(view.w / Math.max(1, box.w - 2 * edge), view.h / Math.max(1, box.h - 2 * edge)), z = Math.min(1, fit(0));
  return z >= SMALL ? { whole: true, zoom: z } : fit(EDGE) >= SMALL ? { whole: true, zoom: SMALL } : { whole: false, zoom: READ };
}

/** WHAT THE PAGE SAYS WHERE NOBODY DEALS WITH ANYBODY YET: 'lead' (whoever leads is here alone) · 'nobody' · null: there is a picture, also of one member that nobody leads. `n` = who stands on it */
const few = (n, led) => (led ? (n < 2 ? 'lead' : null) : n ? null : 'nobody');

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

module.exports = { W, H, GAP_X, GAP_Y, EDGE, BUDGET, WAYS, STRIDE, STILL, ARROWS, linesOf, layout, road, hits, inView, firstLook, few, asker };
