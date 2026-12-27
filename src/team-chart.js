'use strict';
// THE CHART OF A TEAM: which lines it has, where each card stands, and which way a line goes round a card (row B-5418; 主开发 r18278 after the owner's picture, lane bl-design). PURE (CJS), imports nothing.
//
// THE HUB LAYS IT OUT ONCE AND HANDS THE PLACES ON (src/server/team-chart.js), so all pages show one picture; the page draws what it is given and asks `road` alone, while its cards move.
//   NOBODY STANDS ABOVE ANYBODY. Each pair has a wished distance, short where the two talk much; the picture is the one that keeps these best without a card on another.
//   WHO MANAGES WHOM IS AN ARROW, and not every one: the lead may do all of it to everybody, so its arrow goes only to whom it deals with itself (they talk, or nobody else manages that one); a right over the whole team is a mark
//   on the card of whoever has it. Word for word, the lead would have a line to each and pull all of them close.
//   IT STAYS CALM. The next picture begins at the places that stand, and nobody goes further than STRIDE in one of them. Only a team that was never drawn is laid out from many beginnings, the best of them kept.
//   WHAT IT COSTS IS COUNTED IN STEPS (one pair of cards looked at once), never in time: BUDGET is all that a first picture may take.
const W = 148, H = 58;                    // a card
const GAP_X = 26, GAP_Y = 32;             // what is left free between two of them, beside or below each other
const EDGE = 24, ROUND = 10;              // …around the whole picture, and between a card and a line that goes round it
const NEAR = W * 1.12, TALK = 225, MANAGED = 370, APART = 430;   // the wished distances: next to each other for those who talk most, a right alone, nothing at all
const WIDE = 1.3;                         // a picture is wider than it is high
const BUDGET = 500000, STARTS = 60, ROUNDS = 120, ON = 60, STRIDE = 90;
/** the rights that are had over somebody and show as an arrow: the others change nothing about whom they are over */
const ARROWS = Object.freeze(['end', 'set', 'give', 'context']);

/**
 * THE LINES. `here`: everybody of the team; `lead`; `rights`: { key: [{ act, whole, now: [keys] }] }, what each member has and whom it reaches now (src/team-rights.js rowsOf); `pairs`: [{ a, b, weight }], who wrote to whom
 * (src/team-talk.js pairsOf) → { lines: [{ a, b, weight, ab, ba }], whole: [keys] }: `ab` = a manages b, `whole` = whoever manages the whole team
 */
function linesOf({ here, lead = null, rights = {}, pairs = [] }) {
  const over = new Map(), whole = new Set(), add = (a, b) => { if (!over.has(a)) over.set(a, new Set()); over.get(a).add(b); };
  for (const a of here) if (a !== lead) for (const r of rights[a] || []) if (ARROWS.includes(r.act)) { if (r.whole) whole.add(a); else for (const b of r.now) if (b !== a && b !== lead && here.includes(b)) add(a, b); }
  const managed = (b) => [...over].some(([a, set]) => a !== b && set.has(b)) || [...whole].some((a) => a !== b), talk = new Map(pairs.map((p) => [[p.a, p.b].sort().join(' '), Number(p.weight) || 0]));
  const lines = []; for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) {
    const a = here[j], b = here[i], weight = talk.get([a, b].sort().join(' ')) || 0, by = (x, y) => (x === lead ? weight >= 1 || !managed(y) : !!over.get(x) && over.get(x).has(y)), ab = by(a, b), ba = by(b, a);
    if (ab || ba || weight >= 1) lines.push({ a, b, weight, ab, ba });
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
function past(p, q, cards) {
  const x = W / 2 + ROUND, y = H / 2 + ROUND, at = [p, q, ...cards.flatMap((c) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: c.x + i * x, y: c.y + j * y })))];
  const far = at.map(() => Infinity), from = at.map(() => -1), left = new Set(at.keys()); far[0] = 0;
  while (left.size) {
    let n = -1; for (const i of left) if (n < 0 || far[i] < far[n]) n = i; if (n === 1 || far[n] === Infinity) break; left.delete(n);
    for (const i of left) { const d = far[n] + Math.hypot(at[i].x - at[n].x, at[i].y - at[n].y); if (d < far[i] && !cards.some((c) => hits(at[n], at[i], c))) { far[i] = d; from[i] = n; } }
  }
  const way = []; for (let i = from[1]; i > 0; i = from[i]) way.unshift(at[i]); return way;
}
/** THE BENDS OF THE LINE from the card `a` to the card `b`, [] where it goes straight: it passes behind nobody. `at`: { key: { x, y } }, the middle of each card */
function road(a, b, at) {
  const others = Object.keys(at).filter((k) => k !== a && k !== b), round = new Set(); let way = [];
  for (;;) {
    const all = [at[a], ...way, at[b]], more = others.filter((k) => !round.has(k) && all.some((p, i) => i > 0 && hits(all[i - 1], p, at[k]))); if (!more.length) return way.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    for (const k of more) round.add(k); way = past(at[a], at[b], [...round].map((k) => at[k]));
  }
}

/** how far each two of them would like to stand from each other */
function wished(ids, lines) {
  const n = ids.length, ix = new Map(ids.map((k, i) => [k, i])), close = Math.max(0.72, Math.min(1, Math.sqrt(7 / n))), D = ids.map((_, i) => ids.map((__, j) => (i === j ? 0 : Infinity)));
  for (const l of lines) { const i = ix.get(l.a), j = ix.get(l.b); D[i][j] = D[j][i] = (l.weight >= 1 ? NEAR + TALK / (1 + l.weight / 8) : MANAGED) * close; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i][j] = Math.min(D[i][j], (D[i][k] + D[k][j]) * 0.92);
  return D.map((row) => row.map((d) => (d === Infinity ? APART * close : d)));
}
/** two cards on each other go apart, each by half, the shorter way → was there any */
function apart(P) {
  let any = false;
  for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) {
    const p = P[i], q = P[j], x = W + GAP_X - Math.abs(p.x - q.x), y = H + GAP_Y - Math.abs(p.y - q.y); if (x <= 0.01 || y <= 0.01) continue; any = true;
    if (x < y * 2) { const s = ((p.x >= q.x ? 1 : -1) * x) / 2; p.x += s; q.x -= s; } else { const s = ((p.y >= q.y ? 1 : -1) * y) / 2; p.y += s; q.y -= s; }
  }
  return any;
}
/** …until there is none. Cards that keep pushing each other round in a ring are drawn out from the middle, which ends: no two of them have the same one */
function clear(P) {
  for (let k = 0; k < 40; k++) if (!apart(P)) return P;
  P.forEach((p, i) => { p.x += i * 0.01; p.y += i * 0.013; });
  for (let k = 0; k < 400; k++) { const free = P.every((p, i) => P.every((q, j) => j >= i || Math.abs(p.x - q.x) >= W + GAP_X - 0.02 || Math.abs(p.y - q.y) >= H + GAP_Y - 0.02)); if (free) return P; for (const p of P) { p.x *= 1.1; p.y *= 1.1; } }
  return P;
}
/** `rounds` times each goes where the others would have it, the near ones first */
function pull(P, D, rounds, spent) {
  let at = P; const n = P.length;
  for (let k = 0; k < rounds; k++) {
    at = at.map((p, i) => { let x = 0, y = 0, w = 0; at.forEach((q, j) => { if (i === j) return; const dx = p.x - q.x, dy = (p.y - q.y) * WIDE, d = Math.hypot(dx, dy) || 1, z = 1 / (D[i][j] * D[i][j]); x += z * (q.x + (dx / d) * D[i][j]); y += z * (q.y + ((dy / d) * D[i][j]) / WIDE); w += z; }); return w ? { x: x / w, y: y / w } : p; });
    apart(at); spent.steps += (n * (n - 1)) / 2;
  }
  return at;
}
/** what is wrong with a picture: distances that are not as wished, lines that cross, a line behind a card */
function wrong(P, D, ends) {
  let c = 0; const side = (a, b, p) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) c += ((Math.hypot(P[i].x - P[j].x, (P[i].y - P[j].y) * WIDE) - D[i][j]) / D[i][j]) ** 2;
  ends.forEach(([a, b], i) => {
    for (let j = 0; j < i; j++) { const [e, f] = ends[j]; if (a !== e && a !== f && b !== e && b !== f && side(P[a], P[b], P[e]) !== side(P[a], P[b], P[f]) && side(P[e], P[f], P[a]) !== side(P[e], P[f], P[b])) c += 3; }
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
 * WHERE EACH STANDS. `here`; `lines` (linesOf); `beside`: { key: key }, next to whom one that is new comes up (whoever opened it); `was`: the places of the picture before, null for the first one
 * → { box: { x, y, w, h }, at: { key: { x, y } }, roads: [[{ x, y }]] a line, steps }. The places keep one zero from picture to picture, so whoever did not move has the same ones; `box` is the frame around them all
 */
function layout({ here, lines, beside = {}, lead = null, was = null }) {
  const n = here.length, spent = { steps: 0 }; if (!n) return { box: { x: 0, y: 0, w: 0, h: 0 }, at: {}, roads: [], steps: 0 };
  const D = wished(here, lines), ix = new Map(here.map((k, i) => [k, i])), ends = lines.map((l) => [ix.get(l.a), ix.get(l.b)]), had = here.filter((k) => was && was[k]); let P;
  if (n === 1) P = [{ x: 0, y: 0 }];
  else if (had.length) {
    const at = new Map(had.map((k) => [k, { ...was[k] }])); for (const k of here) if (!at.has(k)) at.set(k, placeFor(at.get(beside[k]) || at.get(lead) || at.get(had[0]), [...at.values()]));
    const from = here.map((k) => ({ ...at.get(k) })), to = pull(from, D, ON, spent);
    P = clear(to.map((p, i) => { const f = from[i], d = Math.hypot(p.x - f.x, p.y - f.y); return d <= STRIDE || !had.includes(here[i]) ? p : { x: f.x + ((p.x - f.x) * STRIDE) / d, y: f.y + ((p.y - f.y) * STRIDE) / d }; }));
  } else {
    const one = (n * (n - 1)) / 2, look = one + (ends.length * (ends.length - 1)) / 2 + ends.length * n, rounds = Math.max(20, Math.min(ROUNDS, Math.floor((BUDGET - look) / one))), each = one * rounds + look, starts = Math.max(1, Math.min(STARTS, Math.floor(BUDGET / each))), R = 90 + 22 * n; let best = Infinity;
    for (let s = 0; s < starts; s++) {
      const p = pull(here.map((_, i) => ({ x: Math.cos(i * 2.399 + s) * R * (0.4 + 0.1 * ((i * 7 + s) % 9)), y: (Math.sin(i * 2.399 + s * 1.7) * R * (0.4 + 0.1 * ((i * 5 + s) % 9))) / WIDE })), D, rounds, spent), c = wrong(p, D, ends);
      spent.steps += look; if (c < best) { best = c; P = p; }
    }
    P = clear(P);
  }
  const at = Object.fromEntries(here.map((k, i) => [k, { x: Math.round(P[i].x), y: Math.round(P[i].y) }])), roads = lines.map((l) => road(l.a, l.b, at));
  // (a line may go round the outermost card: the picture has room for it)
  const all = [...Object.values(at).flatMap((p) => [{ x: p.x - W / 2, y: p.y - H / 2 }, { x: p.x + W / 2, y: p.y + H / 2 }]), ...roads.flat()];
  const x = Math.min(...all.map((p) => p.x)) - EDGE, y = Math.min(...all.map((p) => p.y)) - EDGE; return { box: { x, y, w: Math.max(...all.map((p) => p.x)) + EDGE - x, h: Math.max(...all.map((p) => p.y)) + EDGE - y }, at, roads, steps: spent.steps };
}

module.exports = { W, H, GAP_X, GAP_Y, EDGE, BUDGET, STRIDE, ARROWS, linesOf, layout, road, hits };
