#!/usr/bin/env node
// THE TWO-SOONEST HIGHLIGHT NEVER LANDS ON THE POOL ROW (2026-09-18, owner:
// "你会把池账号也算作即将刷新的账号然后 highlight"). The roster marks the two rows
// whose "next reset" countdown is smallest (markSoonRows → .usage-acct-soon,
// 2026-09-15). A POOL row prints its current TARGET's countdown (that is what
// the pool bills right now), so ranking it spent one of the two slots on a
// member that is already listed — the owner's roster lit "全部" (mirroring
// Member M at 4h34m) and one member, and the second-soonest member went dark.
// The rule now skips rows flagged data-pooled; the pool keeps its countdowns.
// SINCE ROW B-6631 the mark is A THIN GREEN LINE LEFT OF THE NAME (the owner, 2026-12-30; before it a green ground, which was read as a state of the
// account), its reason the name's tip and a line at the head of the «…» (`row.__soon`), and a short list has no «soonest»: two of four or more, one of two or three
// Real markSoonRows over a fake list (manage-agents.js imports in node).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }
const { markSoonRows } = await import(path.join(REPO, 'src/lib/manage-agents.js'));

const NOW = Date.parse('2026-09-18T03:00:00Z');
const M = 60 * 1000, H = 60 * M;
// a fake roster row: its rings carry the instant it counts to (data-next-ms), the row carries data-pooled for a pool
const mkRow = (id, { nextMs = null, pooled = false, out = false } = {}) => {
  const classes = new Set();
  const lbl = nextMs == null ? null : { dataset: { nextMs: String(nextMs) } };   // (the row's rings: `.acct-usage`, stamped with the one instant that this row counts to)
  return {
    id, dataset: { id, ...(pooled ? { pooled: '1' } : {}), ...(out ? { out: '1' } : {}) },
    classList: { toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); }, contains: (c) => classes.has(c) },
    querySelector: (sel) => (sel === '.acct-usage[data-next-ms]' ? lbl : null), lbl,
  };
};
const mkList = (rows) => ({ querySelectorAll: (sel) => (sel === '.acct-key-row' ? rows : []) });
const soon = (rows) => rows.filter((r) => r.classList.contains('usage-acct-soon')).map((r) => r.id);

console.log('— the incident shape');
{
  const rows = [
    mkRow('pool', { nextMs: NOW + 4 * H + 34 * M, pooled: true }), // "全部" → mirrors Member M
    mkRow('memberL', { nextMs: NOW + 2 * H + 4 * M }),
    mkRow('memberM', { nextMs: NOW + 4 * H + 34 * M }),
    mkRow('memberP', { nextMs: NOW + 13 * H + 3 * M }),
    mkRow('memberB', { nextMs: NOW + 5 * 24 * H }),
    mkRow('login', {}),                                            // the machine login: no countdown
  ];
  markSoonRows(mkList(rows), NOW);
  ok('the two soonest MEMBERS light up (L 2h4m, M 4h34m) — the pool row does not', JSON.stringify(soon(rows)) === '["memberL","memberM"]', JSON.stringify(soon(rows)));
  ok('the pool row is told no reason, and its rings keep the instant they count to (it is not a candidate, it is not unlabelled)', rows[0].__soon === '' && rows[0].lbl.dataset.nextMs === String(NOW + 4 * H + 34 * M), rows[0].__soon);
  ok('a marked member says why, and when', gateOf(/^its limits come back soonest here: /.test(rows[1].__soon)) && verdictOf(/^its limits come back soonest here: /.test(rows[2].__soon)) && rows[1].__soon !== rows[2].__soon, [rows[1].__soon, rows[2].__soon].join(' | '));
  ok('a row with no countdown is never marked', !rows[5].classList.contains('usage-acct-soon'));
}
console.log('— NEGATIVE CONTROL: the pre-fix shape (no data-pooled flag) is exactly the bug');
{
  const rows = [mkRow('pool', { nextMs: NOW + 4 * H + 34 * M, pooled: false }), mkRow('memberL', { nextMs: NOW + 2 * H + 4 * M }), mkRow('memberM', { nextMs: NOW + 4 * H + 34 * M }), mkRow('memberP', { nextMs: NOW + 13 * H })];
  markSoonRows(mkList(rows), NOW);
  ok('without the flag the pool takes a slot (L + pool, DOM order) — the control proves the flag is what excludes it', JSON.stringify(soon(rows).sort()) === '["memberL","pool"]', JSON.stringify(soon(rows)));
}
console.log('— edges');
{
  const rows = [mkRow('pool', { nextMs: NOW + 10 * M, pooled: true }), mkRow('only', { nextMs: NOW + 3 * H })];
  markSoonRows(mkList(rows), NOW);
  ok('one member + a pool: nothing is marked (one account alone is «the soonest» of nothing)', soon(rows).length === 0, JSON.stringify(soon(rows)));
  const rows2 = [mkRow('pool', { nextMs: NOW + 10 * M, pooled: true })];
  markSoonRows(mkList(rows2), NOW);
  ok('a pool alone marks nothing', soon(rows2).length === 0);
  const rows3 = ['a', 'b', 'c', 'd', 'e'].map((id, i) => mkRow(id, { nextMs: NOW + (i + 1) * 10 * M })), three = rows3.slice(1, 4);
  markSoonRows(mkList(rows3), NOW); const first = soon(rows3).join();
  markSoonRows(mkList(rows3), NOW + 15 * M); // a's reset has PASSED — re-marking drops it
  ok('re-marking after a reset passed moves the mark on (a, b → b, c), and the one it left is told no reason any more', first === 'a,b' && JSON.stringify(soon(rows3)) === '["b","c"]' && rows3[0].__soon === '', JSON.stringify([first, soon(rows3), rows3[0].__soon]));
  markSoonRows(mkList(three), NOW); ok('of three it is one', JSON.stringify(soon(three)) === '["b"]', JSON.stringify(soon(three)));
}
console.log('— row B-fa62: a row whose sign-in lets nothing start takes no slot');
{
  const rows = (out) => [mkRow('out', { nextMs: NOW + 10 * M, out }), mkRow('a', { nextMs: NOW + 20 * M }), mkRow('b', { nextMs: NOW + 30 * M }), mkRow('c', { nextMs: NOW + 40 * M })];
  const out = rows(true), fine = rows(false);
  markSoonRows(mkList(out), NOW); markSoonRows(mkList(fine), NOW);
  ok('its reset is the nearest and it is not marked: the next that can serve is (of three one), and it is told no reason', JSON.stringify(soon(out)) === '["a"]' && out[0].__soon === '', JSON.stringify([soon(out), out[0].__soon]));
  ok('NEGATIVE CONTROL: the same row with its sign-in accepted is the first of the two', JSON.stringify(soon(fine)) === '["out","a"]', JSON.stringify(soon(fine)));
  const { signInOut } = await import(path.join(REPO, 'src/lib/manage-agents.js')), of = (rows, o) => rows.map((a) => signInOut(a, o)).join();
  const OUT = [{ loginState: { state: 'expired' } }, { loginState: { state: 'logged-out' } }, { leaving: 'unproven' }, { leaving: 'elsewhere' }, { signInRefused: { at: 1 } }], IN = [{ loginState: { state: 'expiring' } }, { loginState: { state: 'oat-only' } }, { loginState: { state: 'ok' } }, {}, null];
  ok('such a sign-in: ended, cleared, or one that the pool and a start refuse; not one that ends soon, nor one that runs on its long-lived token', of(OUT) === 'true,true,true,true,true' && of(IN) === 'false,false,false,false,false', [of(OUT), of(IN)].join(' | '));
  ok('in the list of another machine none is taken out: all of it speaks of a folder of this one, and that list holds only what is usable there', of(OUT, { local: false }) === 'false,false,false,false,false', of(OUT, { local: false }));
const ma = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  ok('both rosters stamp it on the row: Claude\'s (a subscription that has run out counts too), Codex\'s', ma.includes("data-out=\"${!selectedHost && (signInOut(a) || a.serve?.state === 'lapsed') ? 1 : 0}\"") && ma.includes('data-out="${signInOut(a, { local: !selectedHost }) ? 1 : 0}"'));
}
console.log('— wiring pins');
{
  const ma = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  ok('the ONE template of a pool\'s row stamps data-pooled, and each roster\'s pools go through it', (ma.match(/data-pooled="1"/g) || []).length === 1 && /function poolRowHtml\([^\n]*\n[^\n]*data-pooled="1"/.test(ma) && (ma.match(/(?<!function )\bpoolRowHtml\(a, \{/g) || []).length === 3);
  ok('markSoonRows reads the flag off the row and excludes it from the ranking', gateOf(/pooled: row\.dataset\?\.pooled === '1'/.test(ma)) && verdictOf(/rows\.filter\(\(r\) => r\.ms > now && !r\.pooled && !r\.out\)/.test(ma)));
  const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
  ok('it is a line left of the name and nothing else: no ground, no colour of the figures', /\n\.acct-key-row\.usage-acct-soon > \.acct-type-icon::after \{ [^}]*width: 2px;[^}]*background: var\(--green\); \}/.test(css) && [...css.matchAll(/\.usage-acct-soon[^{]*\{([^}]*)\}/g)].every((m) => /::after/.test(m[0]) || /^(?:position: relative;|margin-left: [^;]*;)$/.test(m[1].trim())));   // (margin-left: at the narrowest the name makes room for the line, which lay on its first letter)
  ok('…and its words are the name\'s tip and a line at the head of the «…»', /\[who\.__words, row\.__money, row\.__soon\]/.test(fs.readFileSync(path.join(REPO, 'src/lib/account-money-view.js'), 'utf8')) && /if \(row\.__soon\) out\.push\(\{ f: 'soon', quiet: true, h: row\.__soon \}\);/.test(fs.readFileSync(path.join(REPO, 'src/lib/program-cards.js'), 'utf8')));
  ok('ci.mjs runs this suite', verdictOf(/'test-roster-soon-rows'/.test(fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8'))));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
