// codex-worlds.mjs — CONVERSATIONS WITH CODEX, EACH AS ITS FILES, for the suites of its record (row B-333c): the real program's of scripts/fixtures, and made-up ones (scripts/lib/codex-talk.mjs).
// The scratch HOME is set by whoever imports this, BEFORE the product loads: `codexWorlds({ REPO, HOME, require })` looks that the store is that HOME's.
import fs from 'node:fs';
import path from 'node:path';
import { anchored, sceneHome } from '../scratch.mjs';
import { talk, textOf, nameOf, idOf, lay } from './codex-talk.mjs';

export function codexWorlds({ REPO, HOME, require }) {
  const at = (f) => path.join(REPO, f), C = require(at('src/adapters/codex.js')), S = require(at('src/codex-session-store.js')), F = require(at('src/discovery-facts.js'));
  if (HOME !== sceneHome() || !S.CODEX_SESSIONS_DIR.startsWith(HOME + path.sep)) throw new Error('the store is not the scratch HOME\'s');
  /** the store emptied, these files laid in it (name → text) and walked */
  async function store(files) { fs.rmSync(S.CODEX_SESSIONS_DIR, { recursive: true, force: true }); for (const [n, text] of Object.entries(files)) lay(HOME, n, text); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex(); }
  const session = (id, more = {}) => ({ backend: 'codex', mode: 'chat', backendSessionId: id, cwd: '/srv/stand-in', buffer: '', ...more });
  const today = (id, more) => new S.CodexSessionMessages(session(id, more), id, {}).raw();
  /** which files, as the hub knows them */
  async function filesOf(id, { forkedFrom = [] } = {}) { const partial = {}, chain = await S.resolveCodexForkAncestryAsync(id, forkedFrom, { partial }); if (partial.gap) throw new Error(`a gap: ${partial.gap}`); return S.codexHistoryFiles(id, chain, partial.present).files.map((f) => ({ ...f, name: F.codexFileIdOf(f.fp) })); }
  const FIX = path.join(REPO, 'scripts/fixtures'), BACK = JSON.parse(fs.readFileSync(path.join(FIX, 'codex-taken-back-0.177.3.json'), 'utf8')).files, names = Object.keys(BACK).sort(), [A1, A2, A3, A4, B1, B2, K1, K2] = ['01', '1a', '25', '30', '31', '46', '47', '53'].map((t) => names.find((n) => F.codexFileIdOf(n).endsWith('0000000000' + t)));
  const some = (...ns) => Object.fromEntries(ns.map((n) => [n, BACK[n].join('\n') + '\n'])), folder = (d) => Object.fromEntries(fs.readdirSync(path.join(FIX, d)).filter((n) => n.endsWith('.jsonl')).map((n) => [n, fs.readFileSync(path.join(FIX, d, n), 'utf8')]));
  const one = (id, text) => ({ [nameOf(id)]: text });
  /** every world: its files, and the conversations asked of it */
  const P = idOf(1), OLD = idOf(2), NEW = idOf(3), SET = idOf(4), LONG = idOf(5);
  /** a file that says its superseded one's turns again, told at the moment it began */
  const old = talk({ id: OLD, turns: 5 }), again = old.slice(1).map((r, i) => ({ ...r, ordinal: i + 1, timestamp: new Date(Date.parse(old[old.length - 1].timestamp) + 60_000 + i).toISOString() }));
  const second = [{ ...talk({ id: NEW, turns: 1 })[0], timestamp: new Date(Date.parse(old[old.length - 1].timestamp) + 59_000).toISOString() }, ...again, ...talk({ id: NEW, turns: 4, from: 6, first: false, ordinal: again.length + 1, at: 90_000 })];
  /** a clock set back for two turns */
  const set = talk({ id: SET, turns: 8 }); { const a = set.findIndex((r) => r.payload.turn_id === idOf(4, 0xa0004)), b = set.findIndex((r) => r.payload.turn_id === idOf(6, 0xa0006)); for (let i = a; i < b; i++) set[i].timestamp = new Date(Date.parse(set[i].timestamp) - 2400_000).toISOString(); }
  const WORLDS = [
    ['one file, as the program wrote it', some(A1), [[F.codexThreadIdOf(A1)]]],
    ['a conversation taken back once, twice, three times', some(A1, A2, A3, A4), [[F.codexThreadIdOf(A1)]]],
    ['its fork, and the fork taken back', some(A1, A2, A3, A4, K1, K2), [[F.codexThreadIdOf(K1)]]],
    ['one whose very first turn was taken back', some(B1, B2), [[F.codexThreadIdOf(B1)]]],
    ['helpers, in code mode', folder('codex-native-fork'), Object.keys(folder('codex-native-fork')).map((n) => [F.codexThreadIdOf(n)])],
    ['helpers whose files begin with their parent\'s lines', folder('codex-subagent-v2'), Object.keys(folder('codex-subagent-v2')).map((n) => [F.codexThreadIdOf(n)])],
    ['a turn with many messages put into it', one(P, fs.readFileSync(path.join(FIX, 'codex-steer-all-rollout.jsonl'), 'utf8')), [[P]]],
    ['a file with lines nobody knows', one(P, fs.readFileSync(path.join(FIX, 'unknown-records/codex-rollout.jsonl'), 'utf8')), [[P]]],
    ['a long one, made up', one(LONG, textOf(talk({ id: LONG, turns: 40 }))), [[LONG]]],
    ['an older program\'s, with no ids', one(P, textOf(talk({ id: P, turns: 24, ids: false }))), [[P]]],
    ['one with no ids that says when a turn is over', one(P, textOf(talk({ id: P, turns: 24, ids: false, tasks: true }))), [[P]]],
    ['a file that says its superseded one\'s turns again', { ...one(OLD, textOf(old)), ...one(NEW, textOf(second)) }, [[NEW, { forkedFrom: [OLD] }]]],
    ['a clock that was set back for two turns', one(SET, textOf(set)), [[SET]]],
    ['a turn whose end is told twice', one(P, textOf(talk({ id: P, turns: 4 }).flatMap((r) => (r.payload.type === 'task_complete' && r.payload.turn_id === idOf(1, 0xa0001) ? [{ ...r, payload: { type: 'turn_aborted', turn_id: r.payload.turn_id, reason: 'interrupted' } }, r] : [r])))), [[P]]],
    ['a line that is broken, an empty one, and the last one not written whole', one(P, textOf(talk({ id: P, turns: 3 })).replace('\n', '\n{"timestamp":"2027-01-02T09:\n\n') + '{"timestamp":"2027-01-02T11:00:00.000Z","type":"event_msg","pay'), [[P]]],
  ];
  return { C, S, F, store, session, today, filesOf, some, one, folder, WORLDS, A1, A2, A3, A4, B1, B2, K1, K2 };
}

/** THE RECORDS OF SUCH CONVERSATIONS, each in a folder of its own under HOME, and what they are held against: today's reading. `MC`: the suite's copies with an edit · `open`: how a file is opened */
export function codexRecords({ REPO, HOME, require, MC, open }) {
  const at = (f) => path.join(REPO, f), read = (f) => fs.readFileSync(at(f), 'utf8'), REL = 'src/codex-record.js', NOW = require(at(REL)), FORM = require(at('src/record-form.js')), M = require(at('src/record-maker.js')), ROOT = path.join(HOME, 'records'); let nth = 0;
  /** a copy of the maker with one edit in a part of it: the makers that stand between are copied too, each asking the copy below it */
  const over = (rel, from, to, tag) => { const up = { 'src/record-state.js': ['src/record-maker.js', './record-state.js'], 'src/record-maker.js': [REL, './record-maker.js'], 'src/codex-record-source.js': [REL, './codex-record-source.js'], 'src/codex-message-manager.js': [REL, './codex-message-manager.js'] }; let text = anchored(read(rel), from, to, tag), f = rel; while (f !== REL) { const p = MC.write(f, text, tag), [next, ask] = up[f]; text = anchored(read(next), `require('${ask}')`, `require(${JSON.stringify(p)})`, tag); f = next; } return MC.load(REL, text, tag); };
  /** the cards of today's reading, as rows; `still`: is a call kept whole for as long as its end has not come */
  const whole = (recs, conv, still = true) => { const mm = require(at('src/normalizers.js')).createMessageManager('codex', 'r', { threadId: conv }); mm.convertHistory(recs); return mm.messages.map((c) => FORM.rowOf(c, { sessionId: 'r', all: still && c.status === 'pending' })); };
  const face = (r) => `${r.name} ${r.turn} ${r.rev} ${r.marks} ${r.fat} ${r.role} ${r.native || ''} ${r.ts}`;
  /** one conversation's record */
  function record(conv, how = {}) {
    const dir = path.join(ROOT, `w${++nth}`), w = { made: 0, stem: FORM.stemOf({ program: 'codex', conv }), last: null };
    w.make = async (files, { C = NOW, ...o } = {}) => { const r = await C.make({ open, dir, stem: w.stem, made: w.made, files, conv, mark: 'a', ...how, ...o }); if (r.made) w.made = r.made; w.last = r; return r; };
    w.file = () => path.join(dir, FORM.fileOf(w.stem, w.made)); w.ask = (fn) => { const db = open(w.file()); try { return fn(db); } finally { db.close(); } }; w.rows = () => (w.made ? w.ask((db) => db.prepare('SELECT * FROM card ORDER BY ord').all()) : []); w.stops = () => w.ask((db) => M.stopsOf(db));
    return w;
  }
  const parted = (rows, want) => { const a = rows.map(face), b = want.map(face), i = b.findIndex((f, k) => f !== a[k] || rows[k].ord !== k + 1); return i < 0 && a.length === b.length ? null : { at: i < 0 ? b.length : i, of: [a.length, b.length], got: a[i < 0 ? b.length : i], want: b[i], body: rows[i] && rows[i].body.slice(0, 300), should: want[i] && want[i].body.slice(0, 300) }; };
  return { over, whole, face, record, parted };
}
