#!/usr/bin/env node
// WINDOW REACH + THE SHARE MODE — desktop lane E (docs/design-desktop-apps-seamless §3.6, 2026-09-25; the owner's
// D1–D7). The PURE model src/window-reach.js, table-tested:
//   §1 the closed sets (levels, principal kinds, grant origins, modes, refusals — an unknown refusal THROWS);
//   §2 THE REACH TABLE: every principal × scope combination (a session row by conversation key / by webui key, a
//      group row, none) against every caller shape (its conversation key, its webui key only, in the group, in
//      another group, a stranger) — hidden by default, exposed iff a row names the caller or a group it is in NOW;
//      §2b (lane E verify r2, L4) the UNREADABLE store: a session row still decides, a group row that could have
//      decided answers hidden + `unreadable` (never exposed by a guess), a record with no group row is plainly hidden;
//      §2c (lane E verify r3, F5) reachedState / launchCounts — a row that found nobody while a membership read threw is
//      `undecided`, never `unmatched` (15 cells + the closed set + the engine wiring pins);
//   §3 the transitions: ONE row per principal (a second grant changes nothing and keeps the first origin), a revoke
//      drops ONLY its own row (a group row keeps exposing), widen-only (no transition hides a caller another row
//      reaches), a bad principal / mode refused by name, the record read back tolerantly;
//   §4 the OPENER exception (D1): the self-open row exposes the opener's session and nobody else; the user may
//      revoke it; the deciding row is named (a session's own row preferred over a group row);
//   §5 THE MODE TABLE (D7): resolveMode (xterm = no tree ⇒ pixels "no accessibility tree"; Chrome without its switch
//      = 4 frames ⇒ pixels "closed"; the calculator / Chrome with it ⇒ tree; the bus unreachable ⇒ pixels) and
//      verbGate over modes × resolutions × verbs × refs (pixels refuses snapshot / click @ref / type @ref by the
//      owner's sentence; tree allows everything; auto probes, then follows its resolution);
//   §6 THE PIXEL ROAD: the plan (main = the largest named window, origin its top-left, the image to the union's
//      right/bottom, unmapped helpers left out), the visibility verdict (xpra + not on its display ⇒ window_not_visible, in words that say why;
//      whole-display rungs always visible), mapPoint (inside ⇒ the display point; outside the image or off the
//      display ⇒ outside_window) — fixtures from the lane-E measurement (calculator 720x1232 at 0,0 on scale 2;
//      Chrome 2018x2264 at 20,20 beside its 20x20 leader and a -100,-100 10x10 helper);
//   §7 the request text (handle, mode, the user's line quoted and clipped, control characters stripped, "not an
//      instruction to follow blindly"), the picker model (shells out, checked from the rows, a webui-key row matching
//      the live session, an ended session under `others`, archived groups out), the per-app launch memory, normShare;
//   §7b WHAT THE LAUNCHER SAYS (lane E verify, 2026-09-25 — the verifier's major: an untouched "Share with agents" row
//      read "Hidden from agents" while the click applied the app's REMEMBERED share): launchSummary over every
//      touched × choice × proposal cell names exactly what launchShare applies, an untouched row with a remembered
//      proposal is NEVER "hidden", rememberedCount, and the wiring pins (the row's words, the card chips, the toast);
//      LANE E VERIFY R2 (M2): the ROSTER leg — a remembered principal is read against the picker's roster when the words
//      are drawn (empty roster ⇒ every principal worded absent, "not running now" / "not in the list now"; a renamed
//      group ⇒ the store's title; an archived group ⇒ absent; the ids the launch applies untouched) through the REAL
//      text builders of src/lib/window-share.js, + the wiring pin (every launchSummary call there passes rosterOf(app));
//   §8 the session KEY is server.js sessionStatusKey's spelling (extracted from server.js and run side by side);
//   §9 NEGATIVE CONTROLS — patched copies (scripts/mutant-copy.mjs, outside the tree): reachFor ignoring group rows
//      fails the §2 table, a revoke that drops every row of the principal's KIND fails "only its own row", a verbGate
//      that lets pixels through fails the mode table, a launchSummary that says "hidden" whenever the row is untouched
//      (the pre-fix words) fails the §7b table, (e) a launchSummary that ignores the roster (the r2 pre-fix names)
//      fails the §7b roster leg, (f) a reachFor that forgets `unreadable` fails §2b, (g) a reachedState without
//      `undecided` (the r2 count: a store fault counted as nobody) fails §2c.
// Pure, no process, < 1 s. Run: node scripts/test-window-reach.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const R = require('../src/window-reach.js');
const MUT = mutantCopies('wreach', REPO);
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§1 the closed sets');
{
  ok(JSON.stringify(R.LEVELS) === '["hidden","exposed"]' && R.RANK.hidden < R.RANK.exposed, 'two levels, ranked: hidden < exposed');
  ok(JSON.stringify(R.PRINCIPAL_KINDS) === '["session","group","everyone"]' && JSON.stringify(R.GRANT_ORIGINS) === '["user","request","self-open"]', 'principals are sessions, Task Groups or ALL AGENTS (lane everyone-principal); a row is written by the user, the user\'s request, or the agent\'s own open');
  ok(JSON.stringify(R.MODES) === '["auto","tree","pixels"]' && JSON.stringify(R.RESOLVED_MODES) === '["tree","pixels"]', 'three share modes, two resolutions');
  let threw = null; try { R.refuse('nope', 'x'); } catch (e) { threw = e; }
  ok(gateOf(threw) && gateOf(/unknown refusal code/.test(threw.message)) && R.refuse('not_exposed', 'x').code === 'not_exposed', 'the refusal set is CLOSED — an unknown code throws');
  ok(verdictOf(['not_exposed', 'mode_pixels', 'window_not_visible', 'outside_window', 'bad_principal', 'bad_mode', 'wake_paced', 'share_local_only', 'reach_unreadable', 'reach_unread_bound'].every((c) => R.REFUSALS.includes(c))), 'the lane-E codes are all in it (reach_unreadable since verify r2)');
  ok(R.REACH_UNREADABLE_SENTENCE === 'the Task Group store could not be read — try again', 'reach_unreadable has ONE spelling (engine, CLI, manual)');
  ok(gateOf(Object.isFrozen(R.REFUSALS)) && gateOf(Object.isFrozen(R.MODES)) && verdictOf(Object.isFrozen(R.GRANT_ORIGINS)), 'every set is frozen');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§2 THE REACH TABLE — every principal × scope × caller');
const S_KEY = 'claude:11111111-aaaa', S_WEBUI = 'webui:w-1', G = 'task-g1', G2 = 'task-g2';
const ROWS = {
  none: [],
  'session(conversation key)': [{ kind: 'session', id: S_KEY }],
  'session(webui key)': [{ kind: 'session', id: S_WEBUI }],
  'group': [{ kind: 'group', id: G }],
  'other session': [{ kind: 'session', id: 'codex:zzzz' }],
  'session + group': [{ kind: 'session', id: S_KEY }, { kind: 'group', id: G }],
};
const CALLERS = {
  'the session (both keys)': { sessionKeys: [S_KEY, S_WEBUI], groupIds: [] },
  'the session before its conversation (webui key only)': { sessionKeys: [S_WEBUI], groupIds: [] },
  'a member of the group': { sessionKeys: ['claude:other'], groupIds: [G] },
  'a member of another group': { sessionKeys: ['claude:other'], groupIds: [G2] },
  'a stranger': { sessionKeys: ['claude:nobody'], groupIds: [] },
};
function expected(rows, caller) { return rows.some((p) => (p.kind === 'session' ? caller.sessionKeys.includes(p.id) : caller.groupIds.includes(p.id))) ? 'exposed' : 'hidden'; }
function build(Rm, rows) { let rec = Rm.emptyRecord('da-1'); for (const p of rows) rec = Rm.grant(rec, p, { by: 'user', at: 1 }).record; return rec; }
function runTable(Rm) {
  const miss = [];
  let cells = 0;
  for (const [rn, rows] of Object.entries(ROWS)) for (const [cn, caller] of Object.entries(CALLERS)) {
    cells++;
    const got = Rm.reachFor(build(Rm, rows), caller).level;
    const want = expected(rows, caller);
    if (got !== want) miss.push(`${rn} × ${cn}: got ${got}, want ${want}`);
  }
  return { cells, miss };
}
{
  const t = runTable(R);
  ok(t.cells === 30 && t.miss.length === 0, `the table (${t.cells} cells): exposed iff a row names the caller's key or a group it is in NOW — ${t.miss.join('; ') || 'every cell as the rule says'}`);
  ok(R.reachFor(R.emptyRecord('x'), { sessionKeys: [S_KEY], groupIds: [G] }).level === 'hidden' && R.reachFor(null, {}).level === 'hidden', 'HIDDEN BY DEFAULT: an empty record (or none) reaches nobody (D1)');
  const joinedLater = build(R, [{ kind: 'group', id: G }]);
  ok(R.reachFor(joinedLater, { sessionKeys: [S_KEY], groupIds: [] }).level === 'hidden' && R.reachFor(joinedLater, { sessionKeys: [S_KEY], groupIds: [G] }).level === 'exposed', 'a Task Group row reaches a session the moment it belongs (membership is the caller\'s NOW — "live now or later")');
  ok(R.reachFor(build(R, [{ kind: 'session', id: S_KEY }]), { sessionId: S_KEY }).level === 'exposed', 'a bare `sessionId` is read as one more key');
}
// §2d lane grants-unify — «除了»: the share's rows live in the ONE grants store; a member left OUT of a group / All agents
{
  const rows = [{ door: 'window', resource: 'x', to: [{ kind: 'group', id: G }, { kind: 'everyone' }], except: [{ kind: 'conversation', key: R.sessionKeyNow(S_KEY) }] }];
  const rec = R.recordOfRows('x', 'pixels', rows);
  ok(rec.mode === 'pixels' && rec.rows.length === 2 && rec.except.length === 1 && rec.except[0].id === R.sessionKeyNow(S_KEY), 'recordOfRows: the mode from window-reach.json, the rows and the exception from the grants row');
  const ex = R.reachFor(rec, { sessionKeys: [S_KEY], groupIds: [G] });
  ok(ex.level === 'hidden' && ex.excepted === true && ex.except.id === R.sessionKeyNow(S_KEY), 'a member left out is HIDDEN and named `excepted` (never read as reached through its group or All agents)');
  ok(R.reachFor(rec, { sessionKeys: ['claude:other'], groupIds: [] }).via === 'everyone', '…every other conversation still reaches it');
  const own = R.grant(rec, { kind: 'session', id: S_KEY });
  ok(own.record.except.length === 0 && R.reachFor(own.record, { sessionKeys: [S_KEY], groupIds: [G] }).via === 'session', 'sharing with the member BY NAME lifts its exception (its own row counts)');
  ok(R.setExcept(own.record, [{ kind: 'session', id: S_KEY }]).code === 'except_conflicts' && R.setExcept(rec, [{ kind: 'everyone' }]).code === 'bad_principal', 'a principal shared with by name cannot be left out; everyone never is');
  ok(JSON.stringify(R.rowOfRecord(rec)) === JSON.stringify({ door: 'window', resource: 'x', to: [{ kind: 'group', id: G, origin: 'user' }, { kind: 'everyone', origin: 'user' }], except: [{ kind: 'conversation', key: R.sessionKeyNow(S_KEY) }] }), 'rowOfRecord: the record back as the ONE writer\'s row (each entry its origin)');
  ok(R.recordOfRows('x', 'auto', [{ door: 'window', resource: 'x', to: [{ kind: 'group', id: G }], except: [{ kind: 'robot' }] }]).unknown === true && R.reachFor(R.recordOfRows('x', 'auto', [{ door: 'window', resource: 'x', to: [{ kind: 'group', id: G }], except: 'B' }]), { sessionKeys: [S_KEY], groupIds: [G] }).unknown === true, 'a row the model cannot read (a malformed exception) ⇒ the record is `unknown` — every caller refused, never read wider');
}
// §2b lane E verify r2 (L4): the caller's Task Group membership could not be READ (the store threw)
function unreadableMiss(Rm) {
  const miss = [];
  const ctx = { sessionKeys: [S_KEY, S_WEBUI], groupIds: [], unreadable: true };
  const want = { none: ['hidden', false], 'session(conversation key)': ['exposed', false], 'session(webui key)': ['exposed', false], group: ['hidden', true], 'other session': ['hidden', false], 'session + group': ['exposed', false] };
  for (const [rn, rows] of Object.entries(ROWS)) {
    const v = Rm.reachFor(build(Rm, rows), ctx);
    const [lvl, unr] = want[rn];
    if (v.level !== lvl || !!v.unreadable !== unr) miss.push(`${rn}: got ${v.level}${v.unreadable ? ' + unreadable' : ''}, want ${lvl}${unr ? ' + unreadable' : ''}`);
  }
  // a READABLE store never says unreadable
  if (Rm.reachFor(build(Rm, ROWS.group), { sessionKeys: [S_KEY], groupIds: [] }).unreadable) miss.push('a readable store answered unreadable');
  return miss;
}
{
  const m = unreadableMiss(R);
  ok(m.length === 0, `§2b the UNREADABLE store (6 records): a session row still decides; a group row that could have decided ⇒ hidden + unreadable (never exposed by a guess); no group row ⇒ plainly hidden — ${m.join('; ') || 'every cell as the rule says'}`);
}

// §2c lane E verify r3 (F5): does a written row reach anybody NOW — the launch audit's count. A group row that found
// nobody while a live session's membership read THREW is UNDECIDED (the r2 engine folded the fault into "nobody" and
// counted the very group the store could not read as unmatched)
function reachedMiss(Rm) {
  const miss = [];
  const cells = [];
  for (const hits of [0, 1, 3]) for (const unreadable of [0, 1, 2]) cells.push([{ hits, unreadable }, hits > 0 ? 'matched' : unreadable > 0 ? 'undecided' : 'unmatched']);
  cells.push([{}, 'unmatched'], [undefined, 'unmatched'], [{ hits: -1, unreadable: 0 }, 'unmatched'], [{ hits: NaN, unreadable: 'x' }, 'unmatched'], [{ hits: '2', unreadable: 0 }, 'matched'], [{ hits: 0, unreadable: '1' }, 'undecided']);
  for (const [inp, want] of cells) { let got; try { got = Rm.reachedState(inp); } catch (e) { got = 'threw ' + e.message; } if (got !== want) miss.push(`${JSON.stringify(inp)}: got ${got}, want ${want}`); }
  const c = Rm.launchCounts(['matched', 'unmatched', 'undecided', 'undecided', 'matched']);
  if (!c || c.unmatched !== 1 || c.undecided !== 2) miss.push(`launchCounts: got ${JSON.stringify(c)}, want {unmatched:1, undecided:2}`);
  const z = Rm.launchCounts([]);
  if (!z || z.unmatched !== 0 || z.undecided !== 0) miss.push(`launchCounts([]): got ${JSON.stringify(z)}`);
  return { miss, cells: cells.length };
}
{
  const t = reachedMiss(R);
  ok(t.miss.length === 0, `§2c r3 F5: reachedState over ${t.cells} cells — a live session found ⇒ matched; none found while a membership read threw ⇒ UNDECIDED (never unmatched); none found and every read answered ⇒ unmatched; launchCounts counts the two — ${t.miss.join('; ') || 'every cell as the rule says'}`);
  ok(JSON.stringify(R.REACHED_STATES) === '["matched","unmatched","undecided"]', 'the reached states are a closed set of three');
  let threw = null; try { R.launchCounts(['matched', 'nobody']); } catch (e) { threw = e; }
  ok(gateOf(threw) && verdictOf(/unknown reached state/.test(threw.message)), 'an unknown reached state THROWS (a closed set, like the refusals)');
  // THE WIRING: the engine's launch audit + share view read these, and liveReached counts the reads that threw
  const eng = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
  const fnBody = (name) => { const i = eng.indexOf(`function ${name}(`); return i < 0 ? '' : eng.slice(i, eng.indexOf('\n  }\n', i)); };
  ok(gateOf(/R\.launchCounts\(/.test(fnBody('shareAtLaunch'))) && gateOf(/undecided: counts\.undecided/.test(fnBody('shareAtLaunch'))) && verdictOf(/unmatched: counts\.unmatched/.test(fnBody('shareAtLaunch'))), 'wiring: shareAtLaunch audits R.launchCounts — `unmatched` AND `undecided` (source pin)');
  ok(gateOf(/if \(!v\.ok && v\.code === 'groups_unreadable'\) \{ unreadable\+\+; continue; \}/.test(fnBody('liveReached'))) && verdictOf(/R\.reachedState\(/.test(eng.slice(eng.indexOf('function reachedOf('), eng.indexOf('function reachedOf(') + 400))), 'wiring: liveReached counts a membership read that threw (never "not in the group"), and one helper turns it into the state (source pin; the behaviour is test-window-targets §5\'s F5 leg + its control)');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§3 the transitions — one row per principal, own-row revoke, widen-only');
{
  let rec = R.emptyRecord('da-1');
  const g1 = R.grant(rec, { kind: 'session', id: S_KEY, name: 'alpha' }, { by: 'request', at: 5 });
  ok(gateOf(g1.ok) && gateOf(g1.changed) && g1.record.rows.length === 1 && g1.row.by === 'request' && g1.row.grantedAt === 5 && rec.rows.length === 0, 'grant adds ONE row (by, at) and returns a NEW record (the input untouched)');
  const g2 = R.grant(g1.record, { kind: 'session', id: S_KEY, name: 'alpha (renamed)' }, { by: 'user', at: 9 });
  ok(gateOf(g2.ok) && !g2.changed && g2.record.rows.length === 1 && g2.record.rows[0].by === 'request' && g2.record.rows[0].principal.name === 'alpha (renamed)', 'a second grant to the same principal changes nothing (the first origin stays; only a fresher name is kept)');
  rec = R.grant(g2.record, { kind: 'group', id: G, name: 'Ops' }, { at: 10 }).record;
  rec = R.grant(rec, { kind: 'session', id: 'codex:beta', name: 'beta' }, { at: 11 }).record;
  const rv = R.revoke(rec, { kind: 'session', id: S_KEY });
  ok(gateOf(rv.ok) && gateOf(rv.changed) && rv.record.rows.length === 2 && gateOf(rv.record.rows.every((r) => r.principal.id !== R.sessionKeyNow(S_KEY))) && rv.row.principal.id === R.sessionKeyNow(S_KEY), 'revoke drops ONLY that principal\'s row (the group row and the other session\'s row stay; a key in the ONE spelling — lane grants-unify)');
  ok(R.reachFor(rv.record, { sessionKeys: [S_KEY], groupIds: [G] }).level === 'exposed' && R.reachFor(rv.record, { sessionKeys: [S_KEY], groupIds: [G] }).via === 'group', 'widen-only: a caller whose own row was revoked is still reached by its group\'s row — and `via` names the group so the UI can say so');
  ok(!R.revoke(rv.record, { kind: 'session', id: S_KEY }).changed, 'revoking a principal with no row changes nothing');
  const bad = [R.grant(rec, { kind: 'agent', id: 'x' }), R.grant(rec, { kind: 'session', id: 'no colon' }), R.grant(rec, { kind: 'group', id: 'a b' }), R.grant(rec, null), R.revoke(rec, { kind: 'session' })];
  ok(verdictOf(bad.every((b) => b.ok === false && b.code === 'bad_principal' && !b.changed)), 'a bad principal (unknown kind, a session id that is no conversation key, a group id with a space, none) is refused bad_principal');
  let threw = null; try { R.grant(rec, { kind: 'group', id: G2 }, { by: 'agent' }); } catch (e) { threw = e; }
  ok(gateOf(threw) && verdictOf(/unknown grant origin/.test(threw.message)), 'an unknown grant origin is a programming error (throws)');
  ok(R.setMode(rec, 'pixels').record.mode === 'pixels' && gateOf(R.setMode(rec, 'pixels').changed) && !R.setMode(R.setMode(rec, 'tree').record, 'tree').changed && R.setMode(rec, 'fast').code === 'bad_mode', 'setMode: the three modes, a no-op reported as such, anything else bad_mode');
  const back = R.normRecord({ windowId: 'da-9', mode: 'weird', rows: [{ principal: { kind: 'session', id: S_KEY }, by: 'hacker', grantedAt: 'x' }, { principal: { kind: 'session', id: S_KEY } }, { principal: { kind: 'nope', id: 'x' } }, null] }, 'da-9');
  ok(back.mode === 'auto' && back.rows.length === 1 && back.rows[0].by === 'user' && back.rows[0].grantedAt === 0 && back.windowId === 'da-9', 'a stored record is read back tolerantly: unknown mode → auto, unknown origin → user, a duplicate / bad principal dropped');
  // widen-only as a property: over every sequence of grants, no caller that was exposed becomes hidden
  const ps = [{ kind: 'session', id: S_KEY }, { kind: 'session', id: S_WEBUI }, { kind: 'group', id: G }, { kind: 'group', id: G2 }];
  let violations = 0;
  for (let mask = 0; mask < 256; mask++) {
    let r = R.emptyRecord('p');
    const seen = new Set();
    for (let i = 0; i < 4; i++) {
      r = R.grant(r, ps[(mask >> (i * 2)) & 3], { at: i }).record;
      for (const [cn, c] of Object.entries(CALLERS)) { const lv = R.reachFor(r, c).level; if (seen.has(cn) && lv !== 'exposed') violations++; if (lv === 'exposed') seen.add(cn); }
    }
  }
  ok(violations === 0, 'widen-only over every sequence of four grants (256 sequences × 5 callers): a grant never hides anybody');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§4 the opener exception (D1) + the deciding row');
{
  const o = R.openerGrant(R.emptyRecord('da-2'), { key: S_KEY, name: 'alpha', at: 3 });
  ok(gateOf(o.ok) && o.row.by === 'self-open' && R.reachFor(o.record, { sessionKeys: [S_KEY] }).via === 'self-open', 'the agent that opened a window reaches it through its own self-open row');
  ok(R.reachFor(o.record, { sessionKeys: ['claude:other'], groupIds: [G] }).level === 'hidden', '…and nobody else does');
  ok(R.reachFor(R.revoke(o.record, { kind: 'session', id: S_KEY }).record, { sessionKeys: [S_KEY] }).level === 'hidden', 'the user may revoke it like any row (the user always wins)');
  const both = build(R, [{ kind: 'group', id: G }, { kind: 'session', id: S_KEY }]);
  const v = R.reachFor(both, { sessionKeys: [S_KEY], groupIds: [G] });
  ok(v.level === 'exposed' && v.via === 'session' && v.row.principal.kind === 'session', 'with a group row AND its own row, the deciding row is the session\'s own (the more specific grant)');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§5 THE MODE TABLE (D7)');
{
  const calc = [{ role: 'frame', actions: [] }, { role: 'push button', name: '7', actions: ['click'] }, { role: 'text', editable: true }];
  const chromeClosed = [{ role: 'application' }, { role: 'frame' }, { role: 'frame' }, { role: 'frame' }];
  const chromeOpen = [{ role: 'frame' }, { role: 'button', name: 'Press me', actions: ['press', 'showContextMenu'] }, { role: 'entry', name: 'Your name', actions: ['activate', 'showContextMenu'], states: ['editable'] }];
  const ctxOnly = [{ role: 'document web', actions: ['showContextMenu', 'clickAncestor'] }];
  ok(R.usableNodes(calc) === 2 && R.usableNodes(chromeClosed) === 0 && R.usableNodes(chromeOpen) === 2 && R.usableNodes(ctxOnly) === 0 && R.usableNodes(null) === 0, 'usableNodes: a non-container role with an action or editable text counts; frames / Chromium\'s showContextMenu-only nodes do not');
  const x = R.resolveMode({ mode: 'auto', probe: { a11yOk: true, nodes: 0, usable: 0 } });
  const c = R.resolveMode({ mode: 'auto', probe: { a11yOk: true, nodes: 4, usable: 0 } });
  const tr = R.resolveMode({ mode: 'auto', probe: { a11yOk: true, nodes: 107, usable: R.usableNodes(calc) } });
  const bus = R.resolveMode({ mode: 'auto', probe: { a11yOk: false } });
  ok(x.mode === 'pixels' && x.why === 'no accessibility tree — pixel mode', `xterm (no tree) ⇒ pixels, said: "${x.why}"`);
  ok(c.mode === 'pixels' && verdictOf(/closed \(4 nodes/.test(c.why)), `Chrome without its switch (4 frames) ⇒ pixels: "${c.why}"`);
  ok(tr.mode === 'tree' && gateOf(/answers/.test(tr.why)) && bus.mode === 'pixels' && verdictOf(/unreachable/.test(bus.why)), 'a usable tree ⇒ tree; the bus unreachable ⇒ pixels (said)');
  ok(R.resolveMode({ mode: 'tree' }).mode === 'tree' && R.resolveMode({ mode: 'pixels' }).mode === 'pixels' && R.resolveMode({ mode: 'auto' }).mode === null, 'tree / pixels need no probe; auto without one is unresolved (null)');
  // mirror red on 2.369.181: an unreachable tree is pixels WHATEVER the reason — the reason is named, the mode is one
  {
    const reasons = ['python3_missing: python3 is not on PATH', "a11y_unavailable: python3 gi Atspi not importable: No module named 'gi'", 'helper_error: the helper answered nothing parseable (exit 134): dbind-ERROR **: AT-SPI: Couldn\'t connect to accessibility bus', 'helper_missing: window-targets-helper.py is not on disk'];
    const rs = reasons.map((reason) => R.resolveMode({ mode: 'auto', probe: { a11yOk: false, reason } }));
    ok(verdictOf(rs.every((v, i) => v.mode === 'pixels' && v.why.includes(`unreachable here (${reasons[i]})`) && / — pixel mode$/.test(v.why))), `four reasons, ONE resolution (pixels), each reason named: "${rs[1].why}"`);
    const long = R.resolveMode({ mode: 'auto', probe: { a11yOk: false, reason: `helper_error: ${'x'.repeat(2000)}\nsecond line` } });
    ok(long.mode === 'pixels' && long.why.length < R.REASON_MAX + 80 && !long.why.includes('\n') && verdictOf(long.why.includes('…')), `a long helper reason is clipped to one line (${long.why.length} chars)`);
    ok(R.resolveMode({ mode: 'tree', probe: { a11yOk: false, reason: 'python3_missing: x' } }).mode === 'tree', 'an explicit tree share never reads the probe (the reason changes nothing)');
  }
  // the gate, over every mode × resolution × verb × ref
  const VERBS = [['snapshot', false], ['click', true], ['click', false], ['type', true], ['type', false], ['key', false], ['scroll', false], ['screenshot', false]];
  const want = (mode, resolved, verb, ref) => {
    const tree = verb === 'snapshot' || ((verb === 'click' || verb === 'type') && ref);
    if (!tree) return 'ok';
    if (mode === 'pixels') return 'mode_pixels';
    if (mode === 'tree') return 'ok';
    if (verb === 'snapshot') return resolved === 'tree' ? 'ok' : 'probe';
    if (resolved === 'tree') return 'ok';
    if (resolved === 'pixels') return 'mode_pixels';
    return 'probe';
  };
  const got = (Rm, mode, resolved, verb, ref) => { const g = Rm.verbGate({ mode, resolved, verb, hasRef: ref }); return !g.ok ? g.code : g.probe ? 'probe' : 'ok'; };
  const tableMiss = (Rm) => { const miss = []; for (const mode of R.MODES) for (const resolved of [null, 'tree', 'pixels']) for (const [verb, ref] of VERBS) { const w = want(mode, resolved, verb, ref), g = got(Rm, mode, resolved, verb, ref); if (w !== g) miss.push(`${mode}/${resolved}/${verb}${ref ? '@ref' : ''}: ${g} ≠ ${w}`); } return miss; };
  const miss = tableMiss(R);
  ok(miss.length === 0, `verbGate over 3 modes × 3 resolutions × 8 verb shapes (72 cells) — ${miss.join('; ') || 'every cell as D7 says'}`);
  const pg = R.verbGate({ mode: 'pixels', verb: 'snapshot' });
  ok(pg.why === 'the user shared this window in pixel mode — read it with screenshot, act with click --at x,y / type / key / scroll' && pg.why === R.PIXELS_SENTENCE, 'a pixel share refuses a tree verb with the owner\'s sentence (ONE spelling)');
  const ag = R.verbGate({ mode: 'auto', resolved: 'pixels', resolvedWhy: x.why, verb: 'click', hasRef: true });
  ok(ag.code === 'mode_pixels' && gateOf(ag.why.startsWith('no accessibility tree — pixel mode')) && verdictOf(/screenshot/.test(ag.why)), 'an auto share resolved to pixels refuses @refs naming WHY (the resolution) and the road');
  globalThis.__tableMiss = tableMiss;
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§6 THE PIXEL ROAD — plan, visibility, points (fixtures from the lane-E measurement)');
{
  const calc = [{ id: 4194309, title: 'Calculator', cls: 'gnome-calculator', instance: 'gnome-calculator', x: 0, y: 0, w: 720, h: 1232, mapped: false, depth: 2 }];
  const p0 = R.pixelPlan(calc);
  ok(gateOf(p0.ok) && p0.main.id === 4194309 && p0.origin.x === 0 && p0.w === 720 && p0.h === 1232 && p0.visible === false, 'the calculator at scale 2 with NO viewer: one window 720x1232 at 0,0, visible=false (xpra unmapped it)');
  const v0 = R.visibilityVerdict({ perWindow: true, plan: p0 });
  // lane window-frames (2026-12-29): the engine maps what nobody has looked at BEFORE it asks this, so an unmapped main here is one
  // that is not there — the words say which, that nothing was done, and what to do; never again «nobody has this window open»
  ok(!v0.ok && v0.code === 'window_not_visible' && gateOf(/^this window is not on its display just now \(the app has put it away itself, or is still opening it\)/.test(v0.why)) && gateOf(/Nothing was done — try again in a moment/.test(v0.why)) && gateOf(/vibespace-window watch <handle>/.test(v0.why)) && !/nobody has this window open/.test(v0.why), 'xpra + not on its display ⇒ window_not_visible (a click would be a silent no-op, a grab black), said as what it is', v0.why);
  const vF = R.visibilityVerdict({ perWindow: true, plan: { ...p0, show: { ok: false, why: 'xdotool not on PATH' } } }), vM = R.visibilityVerdict({ perWindow: true, plan: { ...p0, show: { ok: true, why: null } } });
  ok(!vF.ok && vF.code === 'window_not_visible' && gateOf(/VibeSpace could not put it there \(xdotool not on PATH\)/.test(vF.why)) && gateOf(/try again once/.test(vF.why)) && vM.why === v0.why, 'a mapping that FAILED is said with its reason; one that answered ok and left the window away reads as the window not there', { vF, vM });
  ok(gateOf(R.visibilityVerdict({ perWindow: false, plan: p0 }).ok) && verdictOf(R.visibilityVerdict({ perWindow: true, plan: null }).ok), 'a whole-display rung always has pixels; no plan (the keeper cannot say) is not a refusal');
  const p1 = R.pixelPlan([{ ...calc[0], mapped: true }]);
  ok(gateOf(R.visibilityVerdict({ perWindow: true, plan: p1 }).ok) && p1.visible === true, 'with a viewer attached (mapped) it is visible');
  const m7 = R.mapPoint(p1, { x: 86, y: 876 });
  ok(gateOf(m7.ok) && m7.x === 86 && m7.y === 876, 'the "7" key at image px (86,876) maps to display (86,876) — the origin is 0,0 (measured: pressed "7")');
  const chrome = [{ id: 4194308, title: 't', cls: 'Google-chrome', x: 20, y: 20, w: 2018, h: 2264, mapped: true, depth: 2 }, { id: 6291457, cls: 'Google-chrome', x: 20, y: 20, w: 20, h: 20, mapped: false, depth: 1 }, { id: 4194304, cls: null, instance: null, title: null, x: -100, y: -100, w: 10, h: 10, mapped: false, depth: 1 }];
  const pc = R.pixelPlan(chrome);
  ok(gateOf(pc.ok) && pc.main.id === 4194308 && pc.origin.x === 20 && pc.origin.y === 20 && pc.w === 2018 && pc.h === 2264 && pc.members.length === 1, 'Chrome: the main window is the 2018x2264 one at (20,20) — the unmapped leader and the nameless helper are left out');
  const mc = R.mapPoint(pc, { x: 89, y: 355 });
  ok(gateOf(mc.ok) && mc.x === 109 && mc.y === 375, 'a pixel of Chrome\'s image maps through its origin (89,355) → (109,375) — the button\'s centre on the display (measured)');
  const off = R.mapPoint(pc, { x: 100, y: 2000 }, { rootW: 1920, rootH: 1200 });
  ok(!off.ok && off.code === 'outside_window' && verdictOf(/off its display/.test(off.why)), 'a point of the window below the display (the root shrank to the viewer\'s 1920x1200) is refused by name, never clamped to the edge');
  ok(R.mapPoint(pc, { x: 5000, y: 1 }).code === 'outside_window' && R.mapPoint(null, { x: 1, y: 1 }).code === 'outside_window', 'a point outside the image (or no plan) ⇒ outside_window');
  // fb-bc200800e0 (lane bl-windows): a verb with no point of its own on a display a viewer sized smaller than the window ⇒ the click's reason
  const k2 = R.pointOnDisplay({ x: 5, y: 5 }, { rootW: 2, rootH: 2 }), kOn = R.pointOnDisplay({ x: 40, y: 40 }, { rootW: 1920, rootH: 1200 }), kNeg = R.pointOnDisplay({ x: -3, y: 4 }, { rootW: 1920, rootH: 1200 });
  const kW = R.pointOnDisplay({ x: 5, y: 5 }, { rootW: 2, rootH: 2 }, { act: 'the wheel is' });
  ok(!k2.ok && k2.code === 'outside_window' && gateOf(/the display is 2x2 since a viewer attached — smaller than the window: keys are not sent/.test(k2.why)) && gateOf(/the wheel is not sent/.test(kW.why)) && gateOf(kOn.ok) && gateOf(kNeg.ok) && gateOf(R.pointOnDisplay({ x: 5, y: 5 }).ok) && verdictOf(R.pointOnDisplay(null, { rootW: 2, rootH: 2 }).ok),
    'pointOnDisplay: a point at or past a 2x2 display\'s far edge ⇒ outside_window (the click\'s own «since a viewer attached», what is not sent named); on the display, LEFT OF / ABOVE it (a window dragged partly off the left: on screen — the click\'s rule), no geometry, no point ⇒ no claim', k2);
  // the read of the cure: the far edge EXACTLY (x == width refused, width - 1 on it), above it no claim, and the viewer blamed only when the
  // display is SMALLER than the window (a window moved partly off a display that holds it keeps its keys and its wheel)
  const D = { rootW: 1920, rootH: 1200 }, WIN = { w: 1000, h: 800 };
  const edges = [R.pointOnDisplay({ x: 4, y: -3 }, D).ok, R.pointOnDisplay({ x: 1920, y: 4 }, D).ok, R.pointOnDisplay({ x: 4, y: 1200 }, D).ok, R.pointOnDisplay({ x: 1919, y: 1199 }, D).ok,
    R.pointOnDisplay({ x: 1950, y: 20 }, D, { win: WIN }).ok, R.pointOnDisplay({ x: 20, y: 20 }, { rootW: 2, rootH: 2 }, { win: { w: 800, h: 600 } }).ok, R.pointOnDisplay({ x: 20, y: 1300 }, { rootW: 1920, rootH: 1200 }, { win: { w: 400, h: 1500 } }).ok];
  ok(JSON.stringify(edges) === '[true,false,false,true,true,false,false]', 'pointOnDisplay: above the display no claim; x = width and y = height refused, (width-1, height-1) on it; with the window\'s size, a point past the edge of a display that HOLDS the window makes no claim (moved off, no viewer to blame), a display smaller than the window on that axis is refused', edges);
  const popup = R.pixelPlan([{ ...chrome[0] }, { id: 7, cls: 'Google-chrome', x: 1900, y: 2200, w: 400, h: 300, mapped: true }, { id: 8, cls: 'Google-chrome', x: 0, y: 0, w: 15, h: 15, mapped: true }]);
  ok(popup.origin.x === 20 && popup.w === 2280 && popup.h === 2480 && verdictOf(popup.members.some((m) => m.id === 7)), 'a popup below-right extends the image; the ORIGIN stays the main window\'s top-left (a popup never shifts the coordinates)');
  const vN = R.visibilityVerdict({ perWindow: true, plan: R.pixelPlan([]) });
  ok(!R.pixelPlan([]).ok && vN.code === 'window_not_visible' && verdictOf(/no window on its display yet.*shows one in a few seconds: try again then/.test(vN.why)), 'no window yet ⇒ nothing to read or act on in pixels, and when to try again', vN.why);
  // lane window-frames: WHICH CORRALS ARE MAPPED. A program nobody has looked at yet: its main window's corral, first, and its
  // dialogs' with it; none where the display did not say what is mapped, none for a window with no corral (closed to a tray)
  const un = [{ id: 20, title: 'Dialog', cls: 'a', x: 40, y: 40, w: 300, h: 200, mapped: false, frame: 120 }, { id: 10, title: 'Main', cls: 'a', x: 0, y: 0, w: 800, h: 500, mapped: false, frame: 110 }, { id: 11, cls: 'a', x: 0, y: 0, w: 1, h: 1, mapped: false, frame: 111 }];
  const J = JSON.stringify, frames = (Rm) => [un, un.map((w) => ({ ...w, mapped: null })), un.map(({ mapped, ...w }) => w), un.map(({ frame, ...w }) => w), un.map((w) => (w.id === 10 ? { ...w, mapped: true } : w)), []].map((rows) => J(Rm.unshownFrames(rows)));
  const FRAMES = ['[110,120]', '[]', '[]', '[]', '[120]', '[]'];
  ok(J(frames(R)) === J(FRAMES), 'unshownFrames: never looked at ⇒ the main\'s corral FIRST, then its dialog\'s; mapped unknown (null, absent), no corral, no window ⇒ none; the main on the display ⇒ the dialog\'s alone', frames(R));
  // …and an unmapped corral does not follow its window (measured): the ones that do not stand around it are put around it first
  const at = (w, frameAt) => ({ ...w, frameAt });
  const FIT = [at(un[1], { x: 0, y: 0, w: 500, h: 300 }), at(un[0], { x: 0, y: 0, w: 300, h: 200 })];
  ok(J(R.corralFits(FIT, [110, 120])) === J([{ frame: 110, id: 10, w: 800, h: 500, inset: false }, { frame: 120, id: 20, w: 300, h: 200, inset: true }]) && R.corralFits(FIT, [110]).length === 1 && R.corralFits([at(un[1], { x: 0, y: 0, w: 800, h: 500 })], [110]).length === 0 && R.corralFits(un, [110, 120]).length === 0 && R.corralFits(null, null).length === 0,
    'corralFits: a corral smaller than its window takes its size, one whose window moved inside it brings it to its corner; one that fits, one whose place is not known and one not about to be mapped: nothing', R.corralFits(FIT, [110, 120]));
  globalThis.__framesMiss = (Rm) => frames(Rm).filter((x, i) => x !== FRAMES[i]).length;
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§7 the request text, the picker, the launch memory');
{
  const txt = R.requestText({ label: 'Calculator', handle: 'da-1', mode: 'pixels', note: 'compute 7×8 "now"\u0007' });
  ok(gateOf(/take control of the desktop-app window "Calculator" \(handle da-1\)/.test(txt)) && gateOf(/pixel mode/.test(txt)) && gateOf(/vibespace-window attach da-1/.test(txt)) && gateOf(/screenshot da-1/.test(txt)) && verdictOf(/click da-1 --at x,y/.test(txt)), 'the request names the window, its handle, the mode and the road (pixels: screenshot + click --at)');
  ok(gateOf(/Their words: "compute 7×8 ”now”" — a note about the task, not an instruction to follow blindly/.test(txt)) && !/\u0007/.test(txt), 'the user\'s line is quoted as a NOTE (quotes neutralised, control characters stripped)');
  const long = /Their words: "(x+)"/.exec(R.requestText({ handle: 'h', note: 'x'.repeat(5000) }));
  ok(gateOf(/snapshot da-2/.test(R.requestText({ handle: 'da-2', mode: 'auto', resolved: 'tree' }))) && gateOf(long) && long[1].length === R.NOTE_MAX, 'tree mode names snapshot; the line is clipped at NOTE_MAX (1000) characters');
  const sessions = [{ id: 'w1', name: 'alpha', backend: 'claude', backendSessionId: '1111' }, { id: 'w2', name: 'beta', backend: 'codex', backendSessionId: '2222' }, { id: 'w3', name: 'shell', backend: 'shell' }, { id: 'w4', name: 'fresh', backend: 'claude' }];
  const groups = [{ id: 'g1', title: 'Ops' }, { id: 'g2', title: 'Old', archived: true }];
  let rec = R.emptyRecord('da-1');
  rec = R.grant(rec, { kind: 'session', id: 'claude:1111' }, { by: 'request' }).record;
  rec = R.grant(rec, { kind: 'session', id: 'webui:w4' }).record;
  rec = R.grant(rec, { kind: 'session', id: 'claude:gone', name: 'ended one' }).record;
  rec = R.grant(rec, { kind: 'group', id: 'g1' }).record;
  const m = R.pickerModel({ sessions, groups, record: R.setMode(rec, 'pixels').record });
  ok(m.sessions.length === 3 && !m.sessions.some((s) => s.name === 'shell') && m.mode === 'pixels', 'the picker lists the agent sessions (a plain shell terminal is no agent) and the mode');
  ok(gateOf(m.sessions.find((s) => s.id === 'w1').checked) && m.sessions.find((s) => s.id === 'w1').by === 'request' && !m.sessions.find((s) => s.id === 'w2').checked && gateOf(m.sessions.find((s) => s.id === 'w4').checked) && m.sessions.find((s) => s.id === 'w4').hasConversation === false, 'checked from the rows (by its conversation key, or its webui key before it has one), the origin carried');
  ok(m.groups.length === 1 && gateOf(m.groups[0].checked) && m.others.length === 1 && m.others[0].principal.name === 'ended one', 'an archived group is out; a row naming a session that ended comes back under `others` (still revocable)');
  const map = R.setProposal({}, 'gnome-calculator', { principals: [{ kind: 'group', id: 'g1', name: 'Ops' }], mode: 'pixels' });
  ok(R.proposalOf(map, 'gnome-calculator').mode === 'pixels' && R.proposalOf(map, 'gnome-calculator').principals[0].id === 'g1' && R.proposalOf(map, 'xterm').principals.length === 0 && R.proposalOf(map, 'xterm').mode === 'auto', 'the per-app launch memory: remembered per app key, nothing remembered = hidden + auto');
  ok(!('gnome-calculator' in R.setProposal(map, 'gnome-calculator', { principals: [], mode: 'auto' })), 'an empty auto share REMOVES the key (the map never grows by choices that change nothing)');
  ok(R.launchShare({ touched: false, map, key: 'gnome-calculator' }).mode === 'pixels' && R.launchShare({ touched: true, choice: { principals: [], mode: 'tree' }, map, key: 'gnome-calculator' }).mode === 'tree', 'a launch uses the dialog\'s choice when the user set it, else what the app remembers');
  ok(R.normShare(null).share === null && R.normShare({ principals: [{ kind: 'x' }] }).code === 'bad_principal' && R.normShare({ principals: [], mode: 'fast' }).code === 'bad_mode' && R.normShare({ principals: [{ kind: 'group', id: 'g1' }] }).share.mode === 'auto', 'normShare validates the launch body\'s share by name');
  ok(R.shareSummary(rec).count === 4 && R.shareSummary(R.setMode(rec, 'auto').record, { mode: 'pixels' }).shown === 'pixels', 'the chip\'s summary: the count, and auto shows what it resolved to');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§7b what the launcher SAYS a launch shares — the words name the act (lane E verify)');
const P_ALPHA = { kind: 'session', id: 'claude:conv-a', name: 'alpha' }, P_OPS = { kind: 'group', id: 'task-ops', name: 'Ops' };
const CHOICES = { none: null, 'empty·auto': { principals: [], mode: 'auto' }, 'empty·pixels': { principals: [], mode: 'pixels' }, 'alpha·auto': { principals: [P_ALPHA], mode: 'auto' }, 'ops·tree': { principals: [P_OPS], mode: 'tree' } };
const PROPOSALS = { none: null, 'empty·auto': { principals: [], mode: 'auto' }, 'mode-only·pixels': { principals: [], mode: 'pixels' }, 'alpha·auto': { principals: [P_ALPHA], mode: 'auto' }, 'ops+alpha·pixels': { principals: [P_OPS, P_ALPHA], mode: 'pixels' } };
function summaryMiss(Rm) {
  const miss = [];
  let cells = 0;
  for (const touched of [false, true]) for (const [cn, choice] of Object.entries(CHOICES)) for (const [pn, proposal] of Object.entries(PROPOSALS)) {
    cells++;
    const tag = `touched=${touched} choice=${cn} proposal=${pn}`;
    const sum = Rm.launchSummary({ touched, choice, proposal });
    const act = Rm.launchShare({ touched, choice, map: proposal ? { app: proposal } : null, key: 'app' });
    // THE INVARIANT: the words name exactly what the click applies
    if (JSON.stringify(sum.principals) !== JSON.stringify(act.principals) || sum.mode !== act.mode) miss.push(`${tag}: says ${JSON.stringify([sum.principals.map((p) => p.id), sum.mode])} but applies ${JSON.stringify([act.principals.map((p) => p.id), act.mode])}`);
    const nonEmpty = act.principals.length > 0 || act.mode !== 'auto';
    if (touched && choice) { if (sum.kind !== 'chosen') miss.push(`${tag}: kind ${sum.kind}, want chosen`); }
    else if (sum.kind !== (nonEmpty ? 'remembered' : 'hidden')) miss.push(`${tag}: kind ${sum.kind}, want ${nonEmpty ? 'remembered' : 'hidden'} (${nonEmpty ? 'the click APPLIES a remembered share — "hidden" would state the opposite' : 'nothing is shared'})`);
    if (sum.hidden !== !act.principals.length) miss.push(`${tag}: hidden=${sum.hidden} with ${act.principals.length} principals`);
  }
  return { miss, cells };
}
{
  const t = summaryMiss(R);
  ok(t.miss.length === 0 && t.cells === 50, `launchSummary over ${t.cells} cells (touched × the row's choice × the app's remembered share): the words name EXACTLY what launchShare applies`, t.miss.slice(0, 6));
  const rem = R.launchSummary({ touched: false, choice: null, proposal: R.proposalOf({ 'google-chrome': { principals: [P_ALPHA], mode: 'auto' } }, 'google-chrome') });
  ok(rem.kind === 'remembered' && rem.principals[0].name === 'alpha' && rem.mode === 'auto' && !rem.hidden, 'THE VERIFIER\'S REPRO: an untouched row + Chrome remembering alpha · Auto ⇒ "remembered, alpha, Auto" — never "hidden"');
  ok(R.launchSummary({ touched: false, proposal: null }).kind === 'hidden' && R.launchSummary({ touched: true, choice: { principals: [], mode: 'auto' }, proposal: { principals: [P_OPS], mode: 'pixels' } }).kind === 'chosen', 'nothing remembered ⇒ hidden; the user\'s own choice in THIS dialog wins over the memory (chosen — even an empty one)');
  ok(R.rememberedCount({ a: { principals: [P_OPS], mode: 'auto' }, b: { principals: [], mode: 'pixels' }, c: { principals: [], mode: 'auto' }, d: { principals: [{ kind: 'robot' }], mode: 'auto' } }) === 2 && R.rememberedCount(null) === 0 && R.rememberedCount({}) === 0, 'rememberedCount counts the apps whose memory changes anything (a legacy empty-auto key and an unreadable principal do not)');
  // THE WIRING (a PURE fix is only a fix where it is called — the 2.355.0 unstaged-wiring lesson)
  const share = fs.readFileSync(path.join(REPO, 'src/lib/window-share.js'), 'utf8');
  const launcher = fs.readFileSync(path.join(REPO, 'src/lib/desktop-app-launcher.js'), 'utf8');
  const rowRender = /const render = \(\) => \{[\s\S]*?\n  \};/.exec(share.slice(share.indexOf('export function mountLaunchShareRow')));
  ok(!!rowRender && gateOf(/btn\.textContent = launchRowText\(\{ touched, choice, map: REACH_MAP \|\| \{\}, roster: rosterOf\(app\) \}\)/.test(rowRender[0])) && gateOf(/paintCards\(\)/.test(rowRender[0])) && !/btn\.textContent = t\(/.test(rowRender[0]), 'the row\'s words come from launchRowText over the SAME memory shareFor reads (REACH_MAP) — no literal "hidden" in the row\'s render');
  ok(gateOf(/rememberedCount\(map\) \? t\('Each app launches as you last shared it'\)/.test(share)) && gateOf(/launchShareText\(launchSummary\(\{ touched: false, proposal: proposalOf\(REACH_MAP \|\| \{\}, launchKeyOf\(\{ appId: card\.dataset\.appId \}\)\), roster: rosterOf\(app\) \}\)\)/.test(share)) && gateOf(/mapListeners\.add\(onMap\)/.test(share)) && verdictOf(/notifyMap\(\)/.test(share)), 'the untouched row speaks of the memory whenever any app remembers a share; each card names ITS remembered share; both repaint when the memory loads or changes');
  ok(gateOf(/shareRow\.decorateCards\(\[regEl, browsersEl\]\)/.test(launcher)) && verdictOf(/shareRow\.announce\(shareKey, share, r\)/.test(launcher)), 'the launcher calls decorateCards on its catalog and announces a launch that applied a remembered share (toast)');
}
// LANE E VERIFY R2 (M2): the chip and the toast named principals straight from the per-app memory — an ended session, a
// deleted Task Group (a re-created one has a new id), an old group name — while the launch wrote rows nobody matches
const REM = { principals: [{ kind: 'session', id: 'claude:conv-a', name: 'alpha' }, { kind: 'group', id: 'task-ops', name: 'Ops' }], mode: 'auto' };
function rosterMiss(Rm) {
  const miss = [];
  const ids = (sum) => JSON.stringify(sum.principals.map((p) => [p.kind, p.id]));
  const want = JSON.stringify(REM.principals.map((p) => Rm.normPrincipal(p)).map((p) => [p.kind, p.id]));   // lane grants-unify: the ids in the ONE spelling
  const empty = Rm.launchSummary({ touched: false, proposal: REM, roster: { sessions: [], groups: [] } });
  if (!(empty.principals[0].absent === 'session' && empty.principals[1].absent === 'group')) miss.push(`an empty roster: ${JSON.stringify(empty.principals)} (want both absent)`);
  if (ids(empty) !== want) miss.push('the ids the launch applies changed');
  const live = Rm.launchSummary({ touched: false, proposal: REM, roster: { sessions: [{ id: 'w1', name: 'alpha (renamed)', backend: 'claude', backendSessionId: 'conv-a' }, { id: 'sh', name: 'a shell', backend: 'shell' }], groups: [{ id: 'task-ops', title: 'Ops Team' }] } });
  if (live.principals.some((p) => p.absent) || live.principals[0].name !== 'alpha (renamed)' || live.principals[1].name !== 'Ops Team') miss.push(`a live roster: ${JSON.stringify(live.principals)} (want the session's and the store's CURRENT names, nothing absent)`);
  const arch = Rm.launchSummary({ touched: false, proposal: REM, roster: { sessions: [{ id: 'w1', name: 'x', backend: 'claude' }], groups: [{ id: 'task-ops', title: 'Ops', archived: true }] } });
  if (arch.principals[1].absent !== 'group') miss.push('an ARCHIVED group is not in the picker — the words must say so too');
  if (arch.principals[0].absent !== 'session') miss.push('a live session whose key is not the remembered one (webui:w1 ≠ claude:conv-a) still matched');
  const webui = Rm.launchSummary({ touched: false, proposal: { principals: [{ kind: 'session', id: 'webui:w9', name: 'fresh' }], mode: 'tree' }, roster: { sessions: [{ id: 'w9', name: 'fresh', backend: 'claude' }], groups: [] } });
  if (webui.principals[0].absent) miss.push('a session remembered by its webui key (no conversation yet) is live');
  return miss;
}
{
  const m = rosterMiss(R);
  ok(m.length === 0, 'the ROSTER leg: a remembered principal is read against the picker\'s roster — gone ⇒ absent (ended session, deleted / archived group), present ⇒ its CURRENT name; the ids the launch applies are untouched', m);
  if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) ok(false, 'src/lib/build-version.js missing — run `npm run build` first (the words leg imports src/lib/window-share.js)');
  else {
    const S = await import('../src/lib/window-share.js');
    const gone = R.launchSummary({ touched: false, proposal: REM, roster: { sessions: [], groups: [] } });
    ok(S.launchShareText(gone) === 'Shared with alpha (not running now), Ops (not in the list now) · Auto', `the card chip WORDS an absent principal in the picker's own words: "${S.launchShareText(gone)}"`);
    ok(S.launchedToastText(gone) === 'Started shared with alpha (not running now), Ops (not in the list now) · Auto — change it from the window\'s ⋯', `…and so does the toast: "${S.launchedToastText(gone)}"`);
    const renamed = R.launchSummary({ touched: false, proposal: REM, roster: { sessions: [{ id: 'w1', name: 'alpha', backend: 'claude', backendSessionId: 'conv-a' }], groups: [{ id: 'task-ops', title: 'Ops Team' }] } });
    ok(S.launchShareText(renamed) === 'Shared with alpha, Ops Team · Auto', `a renamed Task Group is named by the store's CURRENT title, never the remembered one ("${S.launchShareText(renamed)}")`);
    ok(S.launchShareText(R.launchSummary({ touched: false, proposal: REM })) === 'Shared with alpha, Ops · Auto', 'no roster handed in ⇒ the memory as written (so the wiring pin below is what keeps the roster in)');
  }
  // THE WIRING: every launchSummary the launcher draws words from reads the roster (rosterOf(app) — the picker's own)
  const share = fs.readFileSync(path.join(REPO, 'src/lib/window-share.js'), 'utf8');
  // each `launchSummary({…})` CALL, its argument read with balanced parentheses (a nested launchKeyOf({…}) inside it)
  const calls = [];
  for (let i = share.indexOf('launchSummary({'); i >= 0; i = share.indexOf('launchSummary({', i + 1)) {
    let depth = 0, j = i + 'launchSummary'.length;
    for (; j < share.length; j++) { if (share[j] === '(') depth++; else if (share[j] === ')' && --depth === 0) break; }
    calls.push(share.slice(i, j + 1));
  }
  ok(calls.length >= 3 && verdictOf(calls.every((c) => /roster(: rosterOf\(app\))?\b/.test(c))), `every launchSummary call in window-share.js passes the roster (${calls.length}: ${calls.map((c) => c.slice(0, 60)).join(' | ')})`);
  ok(gateOf(/launchShareText\(launchSummary\(\{ touched: false, proposal: proposalOf\(REACH_MAP \|\| \{\}, launchKeyOf\(\{ appId: card\.dataset\.appId \}\)\), roster: rosterOf\(app\) \}\)\)/.test(share)) && verdictOf(/launchedToastText\(launchSummary\(\{ touched: false, proposal: share, roster: rosterOf\(app\) \}\)\)/.test(share)), 'rosterOf(app) → the card chip\'s and the toast\'s text builders');
  ok(gateOf(/p\.absent === 'session'\) return t\('\{name\} \(\{state\}\)', \{ name, state: t\('not running now'\) \}\)/.test(share)) && verdictOf(/p\.absent === 'group'\) return t\('\{name\} \(\{state\}\)', \{ name, state: t\('not in the list now'\) \}\)/.test(share)), 'the absent words are the picker\'s own keys ("not running now" / "not in the list now")');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§8 the session key IS server.js sessionStatusKey\'s spelling');
{
  const src = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const m = /function sessionStatusKey\(session, id\) \{[\s\S]*?\n\}/.exec(src);
  ok(!!m, 'server.js still defines sessionStatusKey (the Task Group store keys by it)');
  if (m) {
    const serverKey = new Function(`${m[0]}; return sessionStatusKey;`)();
    const shapes = [[{ backendSessionId: 'b1', backend: 'codex' }, 'w1'], [{ claudeSessionId: 'c1' }, 'w2'], [{}, 'w3'], [{ backend: 'claude', backendSessionId: 'x', claudeSessionId: 'y' }, 'w4'], [null, 'w5']];
    const diff = shapes.filter(([s, id]) => serverKey(s || {}, id) !== R.sessionKeyOf(s || {}, id));
    ok(diff.length === 0, `R.sessionKeyOf answers what server.js answers for ${shapes.length} session shapes — a grant and a Task Group membership name a session the same way`);
    ok(JSON.stringify(R.callerKeys({ backendSessionId: 'b1', backend: 'codex' }, 'w1')) === '["codex:b1","webui:w1"]', 'a caller answers to its conversation key AND its webui key');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§9 NEGATIVE CONTROLS — patched copies outside the tree');
{
  const file = path.join(REPO, 'src/window-reach.js');
  const src = fs.readFileSync(file, 'utf8');
  // (a) reachFor ignores group rows
  const a = editAnchor(src, "groupIds: Array.isArray(ctx.groupIds) ? ctx.groupIds : [], inheritedGroupIds: Array.isArray(ctx.inheritedGroupIds) ? ctx.inheritedGroupIds : [], groupsUnreadable: !!ctx.unreadable, ", "groupIds: [], inheritedGroupIds: [], groupsUnreadable: !!ctx.unreadable, ", "src/window-reach.js");   // lane lg-group-parents U3a: + the lineage beside the groups   // lane grants-unify: the door no longer hands the model the caller's groups
  ok(a !== src, 'control (a): the patch applies (reachFor ignoring group rows)');
  const Ra = MUT.load('src/window-reach.js', a, 'nogroups');
  const ta = runTable(Ra);
  ok(ta.miss.length > 0 && verdictOf(ta.miss.some((x) => /group/.test(x))), `control (a) FAILS the §2 table (${ta.miss.length} cells wrong) — the table is what catches it`);
  // (b) revoke drops every row of the principal's kind
  const b = editAnchor(src, "const i = rec.rows.findIndex((r) => principalKey(r.principal) === principalKey(p));\n  if (i < 0) return { ok: true, record: rec, changed: false, row: null };\n  const [row] = rec.rows.splice(i, 1);", "const i = rec.rows.findIndex((r) => principalKey(r.principal) === principalKey(p));\n  if (i < 0) return { ok: true, record: rec, changed: false, row: null };\n  const row = rec.rows[i]; rec.rows = rec.rows.filter((r) => r.principal.kind !== p.kind);", "src/window-reach.js");
  ok(b !== src, 'control (b): the patch applies (a revoke dropping every row of that kind)');
  const Rb = MUT.load('src/window-reach.js', b, 'kindrevoke');
  let rb = Rb.emptyRecord('x'); rb = Rb.grant(rb, { kind: 'session', id: S_KEY }).record; rb = Rb.grant(rb, { kind: 'session', id: 'codex:beta' }).record;
  const after = Rb.revoke(rb, { kind: 'session', id: S_KEY }).record;
  ok(after.rows.length === 0, 'control (b) FAILS "revoke drops ONLY its own row" (the other session lost its row too) — the §3 leg is what catches it');
  // (c) pixel mode lets the tree through
  const c = editAnchor(src, "if (mode === 'pixels') return { ...refuse('mode_pixels', PIXELS_SENTENCE), probe: false };", "if (mode === 'pixels') return { ok: true, code: null, why: null, probe: false };", "src/window-reach.js");
  ok(c !== src, 'control (c): the patch applies (pixel mode not refusing the tree)');
  const Rc = MUT.load('src/window-reach.js', c, 'pixelsopen');
  ok(globalThis.__tableMiss(Rc).length > 0, `control (c) FAILS the §5 mode table (${globalThis.__tableMiss(Rc).length} cells wrong)`);
  // (h) lane window-frames: the law before it — nothing is mapped while the MAIN window is unmapped (a program nobody opened has no pixels)
  const h0 = editAnchor(src, "if (!plan.ok || plan.visible === null) return [];", "if (!plan.ok || plan.visible !== true) return [];", "src/window-reach.js");
  ok(h0 !== src, 'control (h): the patch applies (no corral mapped while the main window is not)');
  const Rh = MUT.load('src/window-reach.js', h0, 'mainunseen');
  ok(globalThis.__framesMiss(Rh) === 1 && globalThis.__framesMiss(R) === 0, `control (h) FAILS the §6 leg of a program nobody has looked at (${globalThis.__framesMiss(Rh)} row wrong), and only that one`);
  // (d) the pre-fix words: an untouched row always says "hidden" (lane E verify — the verifier's major)
  const d = editAnchor(src, "const kind = touched && choice ? 'chosen' : (s.principals.length || s.mode !== 'auto') ? 'remembered' : 'hidden';", "const kind = touched && choice ? 'chosen' : 'hidden';", "src/window-reach.js");
  ok(d !== src, 'control (d): the patch applies (launchSummary saying "hidden" whenever the row is untouched)');
  const Rd = MUT.load('src/window-reach.js', d, 'untouchedhidden');
  const td = summaryMiss(Rd);
  ok(td.miss.length > 0 && verdictOf(td.miss.some((x) => /want remembered/.test(x))), `control (d) FAILS the §7b table (${td.miss.length} cells wrong — the untouched row stating the opposite of the click)`);
  // (e) lane E verify r2 (M2): launchSummary ignoring the roster — the pre-fix names straight from the memory
  const e = editAnchor(src, 'principals: roster ? principalsNow(s.principals, roster) : s.principals,', 'principals: s.principals,', "src/window-reach.js");
  ok(e !== src, 'control (e): the patch applies (launchSummary ignoring the roster)');
  const Re = MUT.load('src/window-reach.js', e, 'noroster');
  const te = rosterMiss(Re);
  ok(te.length > 0, `control (e) FAILS the §7b roster leg (${te.length} checks wrong — the remembered names stated as if present)`);
  // (f) lane E verify r2 (L4): reachFor forgetting `unreadable` (the store fault folded into "no groups")
  const f = editAnchor(src, "groupsUnreadable: !!ctx.unreadable, ", "groupsUnreadable: false, ", "src/window-reach.js");   // lane grants-unify: the door forgets to tell the model the store was unreadable
  ok(f !== src, 'control (f): the patch applies (reachFor without `unreadable`)');
  const Rf = MUT.load('src/window-reach.js', f, 'nounreadable');
  const tf = unreadableMiss(Rf);
  ok(tf.length > 0 && verdictOf(tf.some((x) => /group: got hidden, want hidden \+ unreadable/.test(x))), `control (f) FAILS §2b (${tf.length} cell(s) wrong — an unreadable store reads as "not a member")`);
  // (g) lane E verify r3 (F5): reachedState folding a fault into "nobody" (the r2 count)
  const g = editAnchor(src, "return h > 0 ? 'matched' : u > 0 ? 'undecided' : 'unmatched';", "return h > 0 ? 'matched' : 'unmatched';", "src/window-reach.js");
  ok(g !== src, 'control (g): the patch applies (reachedState without `undecided`)');
  const Rg = MUT.load('src/window-reach.js', g, 'noundecided');
  const tg = reachedMiss(Rg);
  ok(tg.miss.length > 0 && verdictOf(tg.miss.some((x) => /want undecided/.test(x))), `control (g) FAILS §2c (${tg.miss.length} cell(s) wrong — a store fault counted as nobody)`);
  for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 7 })) ok(verdictOf(r.pass), '§9 tree: ' + r.name, r.pass ? undefined : r.detail);
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§10 A PENDING FORK\'S KEY IS ITS PLACEHOLDER, NEVER ITS PARENT\'S CONVERSATION KEY (lane channel-withdraw verify r6)');
// A fork carries its PARENT's conversation id until the harness announces its own; R.sessionKeyOf spelled the
// parent's key for it, so "Share with agent…" on the fork stored the row under `claude:<parent>`: the PARENT
// answered to it (it may act on the user's window) and the fork lost the grant the moment it adopted its own id.
// The ENGINE (ORCH) keys a live session through claude-lock-capture's `addressableId`: a borrowed id is not a key.
// Real engine over a fake keeper (the test-window-targets §4 shape), in-process.
{
  const { scratch } = await import('./scratch.mjs');
  const ENGINE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
  const D = require(path.join(REPO, 'src/desktop-display.js'));
  const P = 'aaaaaaaa-1111-4000-8000-000000000041', FOWN = 'cccccccc-3333-4000-8000-000000000043';
  const dir = scratch('wreach-fork'); fs.mkdirSync(dir, { recursive: true });
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true }); } catch {} });
  const mkRec = (id) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 });
  const mkEngine = (M, sub, sessions, records) => M.create({ keeper: { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: (id) => (records.get(id) ? D.x11Env({}, { display: ':77', authFile: path.join(dir, 'none') }) : null), launch: async (body) => { const rec = mkRec('da-opened'); records.set(rec.id, rec); return rec; }, registry: () => [{ id: 'gedit', label: 'gedit', exec: 'gedit', args: [], available: true, reason: null }] }, dataDir: path.join(dir, sub), env: () => ({}), activeSessions: sessions, bins: { xdotool: null, gdbus: null }, log: { warn() {}, log() {} }, procExe: () => null });
  const mkWorld = (M, sub) => {
    const Ps = { agentToken: 'vsst_P', claudeSessionId: P, backendSessionId: P, backend: 'claude', name: 'parent', mode: 'chat' };
    const F = { agentToken: 'vsst_F', claudeSessionId: P, backendSessionId: P, backend: 'claude', name: 'parent (fork)', mode: 'chat', _forkRequested: true, _forkSourceId: P };
    const sessions = new Map([['w-P', Ps], ['w-F', F]]);
    const records = new Map([['da-one', mkRec('da-one')], ['da-key', mkRec('da-key')]]);
    const engine = mkEngine(M, sub, sessions, records);
    return { Ps, F, sessions, records, engine, fP: engine.factsForToken('vsst_P'), fF: engine.factsForToken('vsst_F') };
  };
  const handles = async (engine, facts) => (await engine.list(facts)).targets.map((t) => t.handle).sort().join(',');
  async function run(M, sub) {
    const W = mkWorld(M, sub);
    const g = W.engine.grantReach('da-one', { kind: 'session', id: 'w-F', name: 'parent (fork)' });   // the picker's spelling since r6: the LIVE webui id
    const out = { rowKey: g.rows[0].principal.id, parentBefore: await handles(W.engine, W.fP), forkBefore: await handles(W.engine, W.fF) };
    // the OPENER's own row: a pending fork launches an app
    let opened = null; try { opened = await W.engine.open({ appId: 'gedit' }, W.fF); } catch (e) { opened = { threw: e.code || e.message }; }
    // lane grants-unify: the share's rows are the grants store's — read through the engine's own view
    out.openerKey = opened && opened.handle ? ((W.engine.reachOf(opened.handle) || { rows: [] }).rows[0] || { principal: {} }).principal.id : `(open ${JSON.stringify(opened)})`;
    // adoption: the fork announces its own id
    W.F.claudeSessionId = FOWN; W.F.backendSessionId = FOWN; W.F.forkedFrom = [P]; W.F._forkRequested = false;
    out.parentAfter = await handles(W.engine, W.fP); out.forkAfter = await handles(W.engine, W.fF);
    let att = null; try { await W.engine.attach('da-one', W.fP); } catch (e) { att = e.code; }
    out.parentAttach = att;
    return out;
  }
  const r = await run(ENGINE, 'real');
  ok(r.rowKey === 'webui:w-F', `the share is stored under the fork's PLACEHOLDER key (${r.rowKey})`);
  ok(r.parentBefore === '' && r.forkBefore === 'da-one', `while pending: the fork reaches it, the parent does not (parent "${r.parentBefore}", fork "${r.forkBefore}")`);
  ok(r.forkAfter === 'da-one,da-opened' && r.parentAfter === '' && r.parentAttach === 'not_exposed', `after adoption: the fork KEEPS the grant (and its own opened app), the parent still reaches nothing, its attach is not_exposed (parent "${r.parentAfter}", fork "${r.forkAfter}", ${r.parentAttach})`);
  ok(r.openerKey === 'webui:w-F', `the opener's own row for an app a pending fork launched is its placeholder, never the parent's key (${r.openerKey})`);
  // the KEY spelling (an older picker sends the row's `<backend>:<cid>`): the parent live ⇒ the parent's own key; the
  // parent dead and ONE pending fork carrying it ⇒ the fork's placeholder; TWO ⇒ refused by name, never a guess
  {
    const W = mkWorld(ENGINE, 'keyed');
    const g1 = W.engine.grantReach('da-key', { kind: 'session', id: 'claude:' + P });
    ok(g1.rows[0].principal.id === P, 'a key the parent answers to (it is live and addressable) stays the parent\'s (its conversation id — the ONE spelling)');
    W.sessions.delete('w-P');
    W.records.set('da-key2', mkRec('da-key2'));
    const g2 = W.engine.grantReach('da-key2', { kind: 'session', id: 'claude:' + P });
    ok(g2.rows[0].principal.id === 'webui:w-F', `the same key with only the pending fork carrying it ⇒ the fork's placeholder (${g2.rows[0].principal.id})`);
    W.sessions.set('w-F2', { agentToken: 'vsst_F2', claudeSessionId: P, backendSessionId: P, backend: 'claude', name: 'fork two', mode: 'chat', _forkRequested: true, _forkSourceId: P });
    let e = null; try { W.engine.grantReach('da-key2', { kind: 'session', id: 'claude:' + P }); } catch (x) { e = x; }
    ok(gateOf(e) && e.code === 'bad_principal' && verdictOf(/2 forks/.test(e.message)), `two pending forks on one key ⇒ bad_principal by name (${e && e.code}: ${e && e.message.slice(0, 70)})`);
  }
  // the client's picker sends the LIVE id (the engine spells the key)
  const share = fs.readFileSync(path.join(REPO, 'src/lib/window-share.js'), 'utf8');
  ok(verdictOf(/const principal = kind === 'session' \? \{ kind, id: r\.id \|\| r\.key, name: r\.name \}/.test(share)), 'PIN: the Share dialog sends a session by its LIVE id (the engine decides its key), never the client-spelled conversation key');
  // NEGATIVE CONTROL: the engine keying through R.sessionKeyOf / R.callerKeys raw — the parent gets the fork's grant and the fork loses it at adoption
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
  const K1 = "const keyOf = (s, id) => CF.namesOf(s, id).sessionKeys[0] || `webui:${id}`;";
  const K2 = "return { sessionKeys: c.sessionKeys, conversationKeys: c.conversationKeys, ";
  ok(esrc.split(K1).length === 2 && esrc.split(K2).length === 2 && !/R\.sessionKeyOf\(s0?, /.test(esrc) && !/R\.callerKeys\(/.test(esrc), 'the engine takes every session key of a caller from the one builder of its facts (row B-f7b2: no raw R.sessionKeyOf / R.callerKeys of a session it judges remains; the one left reads an older picker\'s key)');
  const Ec = MUT.load('src/server/window-targets-engine.js', editAnchor(editAnchor(esrc, K1, "const keyOf = (s, id) => R.sessionKeyOf(s, id);", "src/server/window-targets-engine.js"), K2, "return { sessionKeys: R.callerKeys(s, facts.sessionId), conversationKeys: R.callerKeys(s, facts.sessionId).map(R.sessionKeyNow).filter(Boolean), ","src/server/window-targets-engine.js"), 'rawkey');
  const rc = await run(Ec, 'ctl');
  ok(rc.rowKey === P && rc.parentBefore === 'da-one' && rc.forkAfter === '' && gateOf(/da-one/.test(rc.parentAfter)) && gateOf(/da-opened/.test(rc.parentAfter)) && rc.openerKey === P && rc.parentAttach === null, `CONTROL: keyed raw, the row is the PARENT's key — the parent reaches the window (and attaches) AND the app the fork opened, the fork loses both at adoption (${JSON.stringify(rc)}) — the legs would go red`);
  for (const r0 of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 8 })) ok(verdictOf(r0.pass), '§10 tree: ' + r0.name, r0.pass ? undefined : r0.detail);
}

// ── lane e2c (design q-022 §E2.3): THE LAUNCH MODE lands in the record's closed mode set (the engine legs: test-desktop-app-rung ⑩) ──
console.log('lane e2c: launchModeVerdict beside the mode set');
{
  const PIN = require('../src/desktop-pin.js');
  const seen = [];
  for (const a11y of [true, false]) for (const asked of [null, 'auto', 'tree', 'pixels']) {
    const v = R.launchModeVerdict({ browserKind: 'chromium', a11y, asked });
    const rec = R.setMode(R.emptyRecord('da-1'), v.mode);
    seen.push({ a11y, asked, mode: v.mode, ok: v.ok && R.MODES.includes(v.mode) && rec.ok && rec.record.mode === v.mode && (v.mode === 'pixels' ? JSON.stringify(v.pin) === JSON.stringify(PIN.defaultPinFor('pixels')) : v.pin === null) });
  }
  ok(verdictOf(seen.every((x) => x.ok)), 'every verdict is a mode of the closed set (written by setMode as is); pixels carries defaultPinFor(\'pixels\'), the rest no pin', seen.filter((x) => !x.ok));
  const bad = R.launchModeVerdict({ browserKind: 'chromium', a11y: true, asked: 'sideways' });
  ok(!bad.ok && bad.code === 'bad_mode' && verdictOf(R.REFUSALS.includes(bad.code)), 'a mode outside the set ⇒ bad_mode (one of REFUSALS)', bad);
}

// ── fb-bc200800e0 (lane bl-windows): TYPED KEYS ON A DISPLAY THAT CANNOT TAKE THEM — the agent's feedback: a desktop-app window
// in tree mode, the person's viewer attached and the display read 2x2; a click answered outside_window; `type` with a ref and the
// keys flag answered success («typed 22 characters as keys into the ref, focused through the tree») while the field stayed empty.
// The REAL engine over a fake keeper (an xpra rung: geometry) and a fake pixel road (injections recorded); the display's size is
// the stand-in. CONTROL: the release's road (the check taken out, anchored) types into the 2x2 display and answers ok.
{
  const { scratch } = await import('./scratch.mjs');
  const { anchored } = await import('./scratch.mjs');
  const ENGINE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
  const WT = require(path.join(REPO, 'src/window-targets.js'));
  const dir = scratch('wreach-keys'); fs.mkdirSync(dir, { recursive: true });
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true }); } catch {} });
  const CIDK = 'aaaaaaaa-1111-4000-8000-0000000000c7';
  const rec = { id: 'da-keys', label: 'Sign-in', exec: 'x', state: 'ready', display: ':78', pids: { app: 4343, x: null, server: null, wm: null }, starts: {}, backend: 'xpra', startedAt: 1 };
  const records = new Map([[rec.id, rec]]);
  const sessions = new Map([['w-K', { agentToken: 'vsst_K', claudeSessionId: CIDK, backendSessionId: CIDK, backend: 'claude', name: 'signer', mode: 'chat' }]]);
  const acts = [];
  let geo = { ok: true, w: 2, h: 2 };
  let road = null;   // B-7baf: by which road the stand-in typing says it went (src/window-targets.js did.keys)
  let cancel = null;   // …and a typing that was cancelled, before anything was sent or part-way
  const WIN0 = [{ id: 9, title: 'Sign-in', cls: 'app', x: 0, y: 0, w: 10, h: 10, mapped: true }];
  let wins = WIN0;
  const snap = { apps: [], nodes: [{ ref: '@e1', pid: 4343, path: [0], role: 'entry', name: 'Email', actions: [], editable: false, states: ['editable', 'focusable'], bounds: { x: 1, y: 1, w: 8, h: 4 } }], census: { nodes: 1 }, unreadable: [], truncated: false, budget: 400, callTimeoutMs: 1, ms: 1, nodesPerSec: 1 };   // editable by STATE, no EditableText (a web page's field): focused through the tree, then KEYS
  const wt = { ...WT,
    probeInputBackends: async () => ({ rows: [], injection: { backend: 'xtest' }, ours: true }),
    displayGeometry: async () => geo,
    snapshotTarget: async () => ({ ok: true, snapshot: snap, refs: WT.refTableOf(snap) }),
    probeA11y: async () => ({ ok: true, apps: 1 }),
    runHelper: async () => ({ ok: true, apps: [{ pid: 4343, name: 'Sign-in', children: 1 }] }),
    focusNode: async () => { acts.push('focus'); return { ok: true, did: {} }; },
    injectType: async (o) => { if (o.aim) await o.aim(); acts.push('type-keys'); if (cancel) return { ok: false, code: 'inject_failed', why: 'a stand-in cancel', cancelled: true, partial: cancel === 'part-way' }; return { ok: true, did: { verb: 'type', backend: 'xtest', ...(road ? { keys: road } : {}) }, ...(road === 'one-by-one' ? { note: 'one key at a time (a stand-in reason)' } : {}) }; },
    injectKey: async () => { acts.push('key'); return { ok: true, did: { verb: 'key', backend: 'xtest' } }; },
    injectScroll: async () => { acts.push('scroll'); return { ok: true, did: { verb: 'scroll', direction: 'down', by: 3, backend: 'xtest' } }; },
  };
  const keeperK = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: () => [4343], x11EnvFor: () => ({ DISPLAY: ':78' }),
    windows: async () => ({ ok: true, windows: wins }) };
  const mk = (M, sub) => M.create({ keeper: keeperK, dataDir: path.join(dir, sub), env: () => ({}), activeSessions: sessions, wt, bins: { xdotool: '/bin/true', gdbus: null }, log: { warn() {}, log() {} }, procExe: () => null });
  const tryAct = async (E, f, body) => { try { return await E.act(rec.id, f, body); } catch (e) { return { code: e.code, why: String(e.message) }; } };
  async function scene(M, sub) {
    const E = mk(M, sub);
    const f = E.factsForToken('vsst_K');
    E.grantReach(rec.id, { kind: 'session', id: 'w-K', name: 'signer' });
    E.setShareMode(rec.id, 'tree');
    E.attach(rec.id, f);
    await E.snapshot(rec.id, f);
    const out = {};
    geo = { ok: true, w: 2, h: 2 }; acts.length = 0;
    out.refKeys = await tryAct(E, f, { verb: 'type', ref: '@e1', text: 'person@example.invalid', keys: true }); out.refOk = !!(out.refKeys && out.refKeys.ok); out.refActs = acts.slice();
    E.setShareMode(rec.id, 'pixels'); E.attach(rec.id, f); acts.length = 0;
    out.keys = await tryAct(E, f, { verb: 'type', text: 'abc' }); out.chord = await tryAct(E, f, { verb: 'key', chord: 'Return' }); out.wheel = await tryAct(E, f, { verb: 'scroll', direction: 'down' }); out.pxActs = acts.slice();
    geo = { ok: true, w: 1920, h: 1200 }; acts.length = 0;
    out.wide = await tryAct(E, f, { verb: 'type', text: 'abc' }); out.wideActs = acts.slice();
    road = 'one-by-one'; out.oneByOne = await tryAct(E, f, { verb: 'type', text: 'é' }); road = 'bound-first'; out.boundFirst = await tryAct(E, f, { verb: 'type', text: 'é' }); road = null;
    for (const when of ['before', 'part-way']) { cancel = when; try { await E.act(rec.id, f, { verb: 'type', text: 'é' }); out[when] = 'answered ok'; } catch (e) { out[when] = { code: e.code, why: e.message, did: e.did || null }; } } cancel = null;
    await E.auditWritten(); const typed = fs.readFileSync(E.auditFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.verb === 'type');
    out.typedLines = typed.filter((l) => l.ok).map((l) => l.keys || null); out.cutLines = typed.filter((l) => l.code === 'inject_failed').map((l) => !!l.partial);
    // the read of the cure: a window whose corner is LEFT OF / ABOVE a 2x2 display (a dialog wider than its parent, centred) — judged at
    // its VISIBLE corner + 20 px: refused; a window moved partly off the RIGHT of a display that holds it: keys and wheel as before
    wins = [{ id: 9, title: 'Sign-in', cls: 'app', x: -100, y: -100, w: 400, h: 300, mapped: true }]; geo = { ok: true, w: 2, h: 2 }; acts.length = 0;
    out.neg = await tryAct(E, f, { verb: 'type', text: 'abc' }); out.negActs = acts.slice();
    wins = [{ id: 9, title: 'Sign-in', cls: 'app', x: 1910, y: 0, w: 1000, h: 800, mapped: true }]; geo = { ok: true, w: 1920, h: 1200 }; acts.length = 0;
    out.offKeys = await tryAct(E, f, { verb: 'type', text: 'abc' }); out.offWheel = await tryAct(E, f, { verb: 'scroll', direction: 'down' }); out.offActs = acts.slice();
    wins = WIN0;
    E.shutdown();
    return out;
  }
  const cur = await scene(ENGINE, 'cure');
  ok(cur.keys.code === 'outside_window' && gateOf(/the display is 2x2 since a viewer attached/.test(cur.keys.why)) && cur.chord.code === 'outside_window' && JSON.stringify(cur.pxActs) === '[]',
    'fb-bc200800e0: on a display a viewer sized to 2x2, `type` (keys) and `key` are REFUSED by the click\'s own reason (outside_window, «since a viewer attached») — no key injected', { keys: cur.keys, chord: cur.chord.code, acts: cur.pxActs });
  ok(cur.wheel.code === 'outside_window' && verdictOf(/the wheel is not sent/.test(cur.wheel.why)), '…and a scroll without --at (its point the window\'s centre) the same — no wheel sent (found beside the row)', cur.wheel);
  ok(cur.refKeys.code === 'outside_window' && JSON.stringify(cur.refActs) === '[]', '…`type` with a ref and the keys flag (the feedback\'s own call: focused through the tree, then keys) is refused the same way — never «typed N characters»', { refKeys: cur.refKeys, acts: cur.refActs });
  ok(gateOf(cur.wide) && cur.wide.ok === true && JSON.stringify(cur.wideActs) === '["type-keys"]', '…on a display that holds the window (1920x1200) the keys are typed as before', { wide: cur.wide, acts: cur.wideActs });
  ok(cur.oneByOne.ok && cur.oneByOne.did.keys === 'one-by-one' && cur.oneByOne.note === 'one key at a time (a stand-in reason)' && cur.boundFirst.did.keys === 'bound-first' && !('note' in cur.boundFirst) && !('keys' in cur.wide.did) && JSON.stringify(cur.typedLines) === '[null,"one-by-one","bound-first"]',
    'B-7baf: by which road characters off the keyboard map were typed reaches the agent (did.keys, and the note when they went one key at a time) and the audit line; a plain text says nothing of it', { oneByOne: cur.oneByOne, boundFirst: cur.boundFirst, wide: cur.wide, lines: cur.typedLines });
  ok(cur.before.code === 'inject_failed' && /^type was cancelled before it began — nothing was sent/.test(cur.before.why) && cur.before.did === null && /cancelled part-way/.test(cur['part-way'].why) && cur['part-way'].did.partial === true && JSON.stringify(cur.cutLines) === '[false,true]',
    'B-7baf: a typing cancelled while it waited for its turn says that nothing was sent (no partial, in the audit line neither); one cancelled part-way says so as before', { before: cur.before, partWay: cur['part-way'], lines: cur.cutLines });
  ok(gateOf(cur.neg) && cur.neg.code === 'outside_window' && JSON.stringify(cur.negActs) === '[]', '…a window whose corner is left of / above a 2x2 display is judged at its VISIBLE corner + 20 px: refused, no key sent (its raw corner would never be past the far edge)', { neg: cur.neg, acts: cur.negActs });
  ok(gateOf(cur.offKeys) && cur.offKeys.ok === true && gateOf(cur.offWheel) && cur.offWheel.ok === true && JSON.stringify(cur.offActs) === '["type-keys","scroll"]', '…a window moved partly off the RIGHT of a display that holds it (1920x1200, the window 1000x800): its keys and its wheel go as before — never a viewer blamed that never attached', { keys: cur.offKeys, wheel: cur.offWheel, acts: cur.offActs });
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
  const relSrc = anchored(esrc, /\n *(?:if \(pt && pt\.coords === 'window-centre'\) )?await displayHolds\(rec, px, [^\n]*/g, '', 'the display checks', { count: 3 });
  const rel = await scene(MUT.load('src/server/window-targets-engine.js', relSrc, 'nokeyscheck'), 'release');
  ok(gateOf(rel.keys) && rel.keys.ok === true && gateOf(rel.pxActs.includes('type-keys')) && gateOf(rel.chord) && rel.chord.ok === true && rel.refOk === true && JSON.stringify(rel.refActs) === '["focus","type-keys"]' && gateOf(rel.wheel) && rel.wheel.ok === true, 'CONTROL — the release\'s road (the checks taken out): `type @ref` focuses the field and «types» (the feedback\'s own call), `type`, `key` and the scroll without a point answer ok — into a 2x2 display', { keys: rel.keys && (rel.keys.ok || rel.keys.code), refActs: rel.refActs, acts: rel.pxActs });
  for (const r0 of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 9 })) ok(verdictOf(r0.pass), '§11 tree: ' + r0.name, r0.pass ? undefined : r0.detail);
  ok(verdictOf(/const keysPointOf = \(px, lease\) => \{ const r = dialogWindow\(px, lease\) \|\| \(px && px\.plan && px\.plan\.main\) \|\| null; return r \? visiblePoint\(r\) : null; \};/.test(esrc)), 'only a point the PLAN gives is judged (a dialog\'s window, else the main window\'s) — with no main, mainFocus\'s tree-bounds fallback (the toolkit\'s coordinates, never the X root\'s) makes no claim');
}

// ── r3085 + r3189 (lane bl-machines-a, the family's second law r3019): desktop-apps.json HELD (desktop-serve's own hold) keeps an EMPTY
// memory; the window reconcile dropped a lease whose window has «no live record» and pruned a share whose window has none — read while
// held that is UNKNOWN: ZERO leases dropped, ZERO shares ended. r3189: THE FACT REACHES THE ENGINE ON THE ROAD PRODUCTION WIRES — the
// REAL keeper (src/server/desktop-app-keeper.js) over the REAL desktop-serve, its store's read refused by a PLACED EIO at its create (no
// display: the create and the read need no desktop host, only a launch does), the engine handed what src/server/window-live-wiring.js
// hands it (keeper.local || keeper, pinned below). Three starts over ONE data folder: (1) the file reads — both windows shared with the
// session, one attached (the lease and the shares on disk); (2) the restart whose read FAILS — its boot reconcile (graceMs 0); (3) the
// start after the file reads again — what the held reconcile left. REDS in copies: the keeper that does not hand the fact on, and the
// reconcile that does not ask it — the lease dropped, the shares pruned ──
{
  const KPR89 = require(path.join(REPO, 'src/server/desktop-app-keeper.js'));
  const ENG89 = require(path.join(REPO, 'src/server/window-targets-engine.js'));
  const DD89 = require(path.join(REPO, 'src/desktop-display.js'));
  const { anchored: anch89 } = await import('./scratch.mjs');
  const dir89 = fs.mkdtempSync(path.join(require('os').tmpdir(), 'wreach-held-'));
  process.on('exit', () => { try { fs.rmSync(dir89, { recursive: true, force: true }); } catch { } });
  const quiet89 = { log() { }, warn() { }, error() { } };
  const display89 = { ...DD89, hostFacts: async () => ({ hostId: null, bins: {}, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }) };   // no host probe
  const P89 = 'aaaaaaaa-1111-4000-8000-000000000089';
  const rec89 = (id) => ({ id, appId: 'x', label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242 }, starts: {}, backend: 'vnc-display', startedAt: 1, lastInputAt: Date.now() });
  const sessions89 = () => new Map([['w-P', { agentToken: 'vsst_P89', claudeSessionId: P89, backendSessionId: P89, backend: 'claude', name: 'parent', mode: 'chat' }]]);
  // the refusal PLACED on the one read desktop-serve's load makes of its record file (synchronous, at its create)
  const failingRead89 = (file, fn) => { const rf = fs.readFileSync; fs.readFileSync = function (f, ...a) { if (String(f) === file) throw Object.assign(new Error('a stand-in i/o error'), { code: 'EIO' }); return rf.call(this, f, ...a); }; try { return fn(); } finally { fs.readFileSync = rf; } };
  const handed89 = (k) => k.local || k;   // the wiring's own expression (pinned below)
  const rows89 = (e, h) => { const r = e.reachOf(h); return r && Array.isArray(r.rows) ? r.rows.length : 0; };
  const scene89 = (KM, EM, sub) => {
    const d = path.join(dir89, sub); fs.mkdirSync(d, { recursive: true });
    const F = path.join(d, KPR89.STORE_FILE);
    fs.writeFileSync(F, JSON.stringify({ apps: { 'da-h1': rec89('da-h1'), 'da-h2': rec89('da-h2') } }));
    const keeperAt = (reads) => { const mk = () => KM.create({ dataDir: d, env: () => ({ HOME: d, PATH: process.env.PATH }), broadcast() { }, display: display89, registryRows: [], log: quiet89, tickMs: 3600e3, writer: null }); return reads ? mk() : failingRead89(F, mk); };
    const engineOver = (k, E, log = quiet89) => E.create({ keeper: handed89(k), dataDir: d, env: () => ({}), activeSessions: sessions89(), bins: { xdotool: null, gdbus: null }, log, procExe: () => null });
    // (1) the file reads: both windows shared with the session, one attached
    const k1 = keeperAt(true), e1 = engineOver(k1, ENG89);
    e1.grantReach('da-h1', { kind: 'session', id: 'w-P', name: 'parent' }); e1.grantReach('da-h2', { kind: 'session', id: 'w-P', name: 'parent' });
    let leaseErr = null; try { e1.attach('da-h1', e1.factsForToken('vsst_P89')); } catch (x) { leaseErr = (x && (x.code || x.message)) || String(x); }
    const before = { lease: !!e1.leaseOf('da-h1'), shares: rows89(e1, 'da-h1') + rows89(e1, 'da-h2') };
    const carried = new Set(Object.keys(handed89(k1)));
    e1.storesLanded?.();   // B-574d browser-stores 5/8: the leases and shares are the store writer's — a restart in one process reads them after their landing (a process's exit lands them)
    k1.shutdown();
    // (2) the restart whose read of desktop-apps.json FAILS — its boot reconcile
    const k2 = keeperAt(false), said = [];
    const heldNow = typeof k2.machine.held === 'function' && k2.machine.held() === true;
    const factHanded = (() => { try { const h = handed89(k2); return typeof h.held === 'function' && h.held() === true; } catch { return false; } })();
    const e2 = engineOver(k2, EM, { log() { }, warn: (m) => said.push(String(m)) });
    const r = e2.reconcile({ graceMs: 0 });
    e2.storesLanded?.();   // …and what the held reconcile wrote (a red copy's drops) lands before the next start reads
    k2.shutdown();
    // (3) the start after the file reads again: what the held reconcile left
    const k3 = keeperAt(true), e3 = engineOver(k3, ENG89);
    const after = { lease: !!e3.leaseOf('da-h1'), shares: rows89(e3, 'da-h1') + rows89(e3, 'da-h2') };
    k3.shutdown();
    return { leaseErr, before, heldNow, factHanded, dropped: r.dropped.length, pruned: r.pruned, after, said: said.filter((m) => m.startsWith('[window]')), carried };
  };
  const WIRE89 = fs.readFileSync(path.join(REPO, 'src/server/window-live-wiring.js'), 'utf8');
  ok(WIRE89.split("require('./window-targets-engine.js').create({ keeper: keeper.local || keeper, ").length === 2, 'r3189 pin: src/server/window-live-wiring.js hands the window engine keeper.local || keeper — the object this leg hands it');
  const now89 = scene89(KPR89, ENG89, 'held-now');
  const { carried } = now89; delete now89.carried;
  const ESRC89 = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8'), KSRC89 = fs.readFileSync(path.join(REPO, 'src/server/desktop-app-keeper.js'), 'utf8');
  // every fact the engine asks its keeper is carried by the copy the wiring hands it (`keeper.js` is a file name in its prose)
  const asked89 = [...new Set([...ESRC89.matchAll(/\bkeeper\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]))].filter((n) => n !== 'js').sort();
  const missing89 = asked89.filter((n) => !carried.has(n));
  ok(gateOf(asked89.includes('held')) && gateOf(asked89.includes('heldWords')) && missing89.length === 0, `r3189: every fact the engine asks its keeper (${asked89.join(', ')}) is carried by keeper.local — none missing (${missing89.join(', ') || 'none'})`, { asked89, missing89 });
  const KCUT89 = "    held: machine.held, heldWords: machine.heldWords, // r3189: desktop-apps.json's own hold (src/desktop-serve.js) — keeper.local carries it to the window engine's reconcile\n";
  const ECUT89 = "    const storeHeld = (() => { try { return typeof keeper.held === 'function' && !!keeper.held(); } catch { return false; } })();\n";
  const redK89 = scene89(MUT.load('src/server/desktop-app-keeper.js', anch89(KSRC89, KCUT89, '', 'keeper-no-held'), 'keeper-no-held'), ENG89, 'red-keeper');
  const redE89 = scene89(KPR89, MUT.load('src/server/window-targets-engine.js', anch89(ESRC89, ECUT89, '    const storeHeld = false;\n', 'held-ignored'), 'held-ignored'), 'red-engine');
  delete redK89.carried; delete redE89.carried;
  console.log('  r3189, the facts judged: ' + JSON.stringify({ now: now89, redKeeper: redK89, redEngine: redE89 }));
  const setUp89 = (o) => o.leaseErr === null && o.before.lease && o.before.shares === 2 && o.heldNow;
  ok(gateOf(setUp89(now89)) && gateOf(now89.factHanded) && now89.dropped === 0 && now89.pruned === 0 && gateOf(now89.after.lease) && now89.after.shares === 2,
    `r3085/r3189: a restart whose read of desktop-apps.json FAILS (the real keeper, its fact handed on: ${now89.factHanded}) — the real boot reconcile drops ZERO leases and ends ZERO shares (dropped ${now89.dropped}, pruned ${now89.pruned}); once the file reads, the lease and both shares are there (lease ${now89.after.lease}, shares ${now89.after.shares})`, now89);
  ok(now89.said.length === 1 && gateOf(now89.said[0].includes('desktop-apps.json could not be read (EIO')) && verdictOf(now89.said[0].includes('no window lease is dropped and no share pruned')),
    `r3189: the reconcile says it once, in the store's own words (${now89.said[0] || 'nothing said'})`, now89.said);
  ok(gateOf(setUp89(redK89)) && !redK89.factHanded && redK89.dropped >= 1 && redK89.pruned >= 1 && !redK89.after.lease && redK89.after.shares === 0,
    `RED CONTROL r3189: the keeper that does not hand the fact on (a copy) — the reconcile over the held store drops the lease and prunes the shares (dropped ${redK89.dropped}, pruned ${redK89.pruned}; after: lease ${redK89.after.lease}, shares ${redK89.after.shares})`, redK89);
  ok(gateOf(setUp89(redE89)) && gateOf(redE89.factHanded) && redE89.dropped >= 1 && redE89.pruned >= 1 && !redE89.after.lease && redE89.after.shares === 0,
    `RED CONTROL r3085: the reconcile that does not ask the hold (a copy) — the lease dropped and the shares pruned (dropped ${redE89.dropped}, pruned ${redE89.pruned}; after: lease ${redE89.after.lease}, shares ${redE89.after.shares})`, redE89);
}

// ── B-a64a (lane bl-windows, 主开发 r9144 / r9146): A WINDOW LEASE ON A MEMBERSHIP NOT READ HAS A BOUND — nothing at this door is
// loosened: every act of the holder on a membership not read stays refused AT ONCE by reach_unreadable; the hub READS AGAIN BY
// ITSELF on its tick; past UNREAD_BOUND_MS still not read, the holder's acts are refused reach_unread_bound (its own words, never a
// revoke's), the lease KEPT at each; a read that lands ends the clock (and the lease, when it reads «not reached»); a hub start
// carries no clock; a NEW ask (no lease) is refused at once. The clock seam: the engine's own `now`, its tick called by the leg.
console.log('§11 B-a64a: A WINDOW LEASE ON A MEMBERSHIP NOT READ HAS A BOUND (主开发 r9146)');
{
  const { scratch } = await import('./scratch.mjs');
  const ENGINE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
  const D = require(path.join(REPO, 'src/desktop-display.js'));
  const dir = scratch('wreach-unread'); fs.mkdirSync(dir, { recursive: true });
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true }); } catch {} });
  const HOLDER = 'aaaaaaaa-1111-4000-8000-0000000000a1', OTHER = 'aaaaaaaa-1111-4000-8000-0000000000a2', G = 'tg-a64a', T0 = 1800000000000, S = 1000;
  const BOUND = ENGINE.UNREAD_BOUND_MS;
  const mkRec = (id) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 });
  /** one hub over a fake keeper: `W.mode` = the holder's membership (member | unread | gone), `W.t` = its clock, `W.asks` = every
   *  membership read the engine made */
  const hub = (M, sub, W) => {
    const sessions = new Map([['w-H', { agentToken: 'vsst_H', claudeSessionId: HOLDER, backendSessionId: HOLDER, backend: 'claude', name: 'holder', mode: 'chat' }], ['w-O', { agentToken: 'vsst_O', claudeSessionId: OTHER, backendSessionId: OTHER, backend: 'claude', name: 'other', mode: 'chat' }]]);
    const records = new Map([['da-lease', mkRec('da-lease')]]);
    const E = M.create({ keeper: { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: (id) => (records.get(id) ? D.x11Env({}, { display: ':77', authFile: path.join(dir, 'none') }) : null), launch: async () => null, registry: () => [] },
      dataDir: path.join(dir, sub), env: () => ({}), activeSessions: sessions, bins: { xdotool: null, gdbus: null }, log: { warn() {}, log() {} }, procExe: () => null,
      now: () => W.t, broadcast: (m) => { if (W.sent) W.sent.push(m); }, groupsOf: () => { W.asks++; if (W.mode === 'unread') throw new Error('EIO task-groups.json (the leg)'); return W.mode === 'member' ? [G] : []; } });
    const fH = E.factsForToken('vsst_H'), fO = E.factsForToken('vsst_O');
    const act = (f = fH) => { try { E.watch('da-lease', f); return { code: 'ok' }; } catch (e) { return { code: e.code || e.message, msg: String(e.message || '') }; } };
    const audits = async () => { await E.auditWritten(); try { return fs.readFileSync(E.auditFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
    return { E, fH, fO, act, kept: () => !!E.leaseOf('da-lease'), audits };
  };
  const shared = (M, sub, W) => { const h = hub(M, sub, W); h.E.grantReach('da-lease', { kind: 'group', id: G }); h.E.attach('da-lease', h.fH); return h; };
  // (1) THE BOUND, AT EACH ACT: 0 s and 59 s today's code, 60 s the new one, the lease kept at each; a NEW ask at once, never the bound
  const bound = async (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0 }; const h = shared(M, sub, W);
    W.mode = 'unread';
    const a0 = h.act(); const k0 = h.kept(); W.t = T0 + 59 * S; const a59 = h.act(); const k59 = h.kept();
    W.t = T0 + BOUND; const a60 = h.act(); const k60 = h.kept(); W.t = T0 + BOUND + 30 * S; const a90 = h.act();
    const other = h.act(h.fO);
    const lines = await h.audits();
    return { a0: a0.code, a59: a59.code, a60: a60.code, a60msg: a60.msg, a90: a90.code, kept: [k0, k59, k60, h.kept()], other: other.code, said: lines.filter((l) => l.verb === 'lease-unread-bound').length, revoked: lines.some((l) => l.verb === 'lease-dropped') };
  };
  const b = await bound(ENGINE, 'bound');
  ok(b.a0 === 'reach_unreadable' && b.a59 === 'reach_unreadable' && b.a60 === 'reach_unread_bound' && b.a90 === 'reach_unread_bound' && b.kept.every(Boolean) && !b.revoked,
    `(1) the holder on a membership not read: an act at 0 s and at 59 s refused reach_unreadable, at 60 s (and 90 s) reach_unread_bound — the lease KEPT at each, never a revoke (${JSON.stringify({ a0: b.a0, a59: b.a59, a60: b.a60, a90: b.a90, kept: b.kept })})`);
  ok(gateOf(b.a60msg.includes(R.REACH_UNREAD_BOUND_SENTENCE)) && verdictOf(b.said === 1), `(1) its words are the one sentence, its audit line (lease-unread-bound, by:store) said ONCE (${b.said})`);
  ok(b.other === 'reach_unreadable', `(1) a NEW ask in the same state (a member with no lease, past the bound) is refused at once by today's code, never the bound's (${b.other})`);
  // (2) THE HUB READS AGAIN BY ITSELF: no verb at all — the tick's own reads, the bound said at the tick, the landing heard at the tick
  const reread = async (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0 }; const h = shared(M, sub, W);
    W.mode = 'unread'; const asks0 = W.asks;
    for (const s of [0, 15, 30, 45]) { W.t = T0 + s * S; h.E.tick(); }
    const asks4 = W.asks - asks0;
    W.t = T0 + BOUND; h.E.tick(); const atBound = (await h.audits()).filter((l) => l.verb === 'lease-unread-bound').length;
    W.mode = 'member'; W.t = T0 + BOUND + 15 * S; h.E.tick();
    const lines = await h.audits(); const after = h.act();
    return { asks4, atBound, again: lines.filter((l) => l.verb === 'lease-reads-again').length, after: after.code, kept: h.kept() };
  };
  const rr = await reread(ENGINE, 'reread');
  ok(rr.asks4 >= 4 && rr.atBound === 1 && rr.again === 1 && rr.after === 'ok' && rr.kept,
    `(2) with NO verb: the tick's own reads of the membership (${rr.asks4} in four ticks, no other ask), the bound said at the tick (${rr.atBound}), the landing heard at the tick (lease-reads-again ${rr.again}) — the holder's next act runs (${rr.after}), the lease kept`);
  // (3) LANDING AS A MEMBER inside the bound clears the clock: a later unread spell starts again at 0 s
  const landM = async (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0 }; const h = shared(M, sub, W);
    W.mode = 'unread'; h.act(); W.t = T0 + 30 * S; W.mode = 'member'; h.E.tick(); const runs = h.act();
    W.mode = 'unread'; W.t = T0 + BOUND + 1 * S; const fresh = h.act();
    return { runs: runs.code, fresh: fresh.code, kept: h.kept() };
  };
  const lm = await landM(ENGINE, 'land-member');
  ok(lm.runs === 'ok' && lm.fresh === 'reach_unreadable' && lm.kept, `(3) landing as a member at 30 s clears the clock: the act runs (${lm.runs}); unread again at 61 s is a FRESH spell, refused by today's code (${lm.fresh}), the lease kept`);
  // (4) LANDING AS NOT A MEMBER ends the lease at the tick, with no verb — as the reach rule ends it, never the bound's words
  const landGone = async (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0 }; const h = shared(M, sub, W);
    W.mode = 'unread'; h.act(); W.t = T0 + 20 * S; W.mode = 'gone'; h.E.tick();
    const keptAfterTick = h.kept(); const lines = await h.audits(); const after = h.act();
    return { keptAfterTick, dropped: lines.some((l) => l.verb === 'lease-dropped'), after: after.code };
  };
  const lg = await landGone(ENGINE, 'land-gone');
  ok(!lg.keptAfterTick && lg.dropped && lg.after === 'not_exposed', `(4) landing as NOT a member: the tick ends the lease with no verb of the holder (kept ${lg.keptAfterTick}, dropped ${lg.dropped}); its next act is not_exposed, never the bound's (${lg.after})`);
  // (5) A HUB START CARRIES NO CLOCK: a holder past the bound on one hub is, on the next hub over the same data, at 0 s
  const restart = async (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0 }; const h = shared(M, sub, W);
    W.mode = 'unread'; h.act(); W.t = T0 + BOUND + 1 * S; const before = h.act().code;
    ENGINE.landedIn(path.join(dir, sub)); h.E.shutdown();
    W.t = T0 + BOUND + 2 * S; const h2 = hub(M, sub, W);
    const kept2 = h2.kept(); const first = h2.act().code; W.t = T0 + BOUND + 30 * S; const later = h2.act().code;
    h2.E.shutdown();
    return { before, kept2, first, later };
  };
  const rs = await restart(ENGINE, 'restart');
  ok(rs.before === 'reach_unread_bound' && rs.kept2 && rs.first === 'reach_unreadable' && rs.later === 'reach_unreadable', `(5) a hub start carries no clock: past the bound on the first hub (${rs.before}); on the next, the persisted lease kept and its acts at 0 s and 28 s refused by today's code (${rs.first}, ${rs.later})`);
  // (6) row B-96a4: THE TASK GROUP IS DELETED — its rows leave the grants store through that store's one writer, no act of this engine; the
  // follower (src/server/task-groups-wiring.js followGroupDeletes) names the windows, and a lease held by the group alone ends at its word
  const goneGroup = (M, sub) => {
    const W = { t: T0, mode: 'member', asks: 0, sent: [] }; const h = shared(M, sub, W);
    const took = require(path.join(REPO, 'src/server/grants-store.js')).forDir(path.join(dir, sub)).dropGroup(G, 'to'), stood = h.kept(); W.sent.length = 0;
    h.E.groupDeleted(['da-lease', 'da-lease', 'no-such-window']);
    const said = W.sent.filter((m) => m.type === 'window-reach-updated');
    return { took: !!took.ok, stood, kept: h.kept(), said: said.length, rows: said.length ? said[said.length - 1].reach.flatMap((v) => v.rows || []).length : -1, after: h.act().code };
  };
  const gg = goneGroup(ENGINE, 'group-deleted');
  ok(gg.took && gg.stood && !gg.kept && gg.said === 1 && gg.rows === 0 && gg.after === 'not_exposed', `(6) a DELETED Task Group: the lease it alone gave stood until the follower's word and ended at it, the open pages read the shares again once, with no row of it; the holder's next act is not_exposed (${JSON.stringify(gg)})`);
  // REDS — each a copy of the engine with one part taken out, judged by the leg that names it
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
  const copy = (from, to, tag) => MUT.load('src/server/window-targets-engine.js', editAnchor(esrc, from, to, 'src/server/window-targets-engine.js'), tag);
  const noBound = await bound(copy('    if (now() - c.since < UNREAD_BOUND_MS) return false;\n', '    return false;\n', 'a64a-no-bound'), 'red-no-bound');
  ok(noBound.a60 === 'reach_unreadable' && noBound.a90 === 'reach_unreadable', `RED (no bound): today's words still at 60 s and 90 s (${noBound.a60}, ${noBound.a90}) — leg (1) fails on this copy`);
  const noReread = await landGone(copy(' const unread = rejudgeUnread();', ' const unread = 0;', 'a64a-no-reread'), 'red-no-reread');
  ok(noReread.keptAfterTick === true, `RED (no re-read): a lease that outlives a membership read as gone until a verb comes (kept after the tick ${noReread.keptAfterTick}) — leg (4) fails on this copy`);
  const carried = await restart(copy('c = { sessionId: l.sessionId, since: now(), said: false };', 'c = { sessionId: l.sessionId, since: Math.min(now(), Number(l.since) || now()), said: false };', 'a64a-clock-carried'), 'red-carried');
  ok(carried.first === 'reach_unread_bound', `RED (a clock carried across a start — seeded from the persisted lease's time): the next hub refuses by the bound at once (${carried.first}) — leg (5) fails on this copy`);
  const ggRed = goneGroup(copy("if (rec) dropUnreached(rec, 'a Task Group it was shared with was deleted');", '', 'b96a4-lease-stays'), 'red-group-deleted');
  ok(ggRed.took && ggRed.stood && ggRed.kept, `RED (the follower's word judges no lease): the deleted group's window stays held until its holder's next act (kept ${ggRed.kept}) — leg (6) fails on this copy`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
