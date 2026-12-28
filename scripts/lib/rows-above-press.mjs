// WHAT THE TWO SUITES OF THE ROWS ABOVE A LIST STAND ON (lane lg-vault-file): scripts/test-rows-above.mjs (which rows, where they are laid, why none come) and scripts/test-rows-above-coming.mjs (what happens while they are on
// their way). One made-up conversation, a list a person can press on, and the reader's worker, whose answer with a portion of rows waits, or is another one. No server, no browser, no vendor call.
import { mod, MUT, pool, changed, chat, typed, said, when, loaded } from './floor-hub.mjs';

export const SHORT = 'src/server/short-load.js', ROWS = 'src/walk-rows.js', TABLE = 'src/history-rows.js', SOCKET = 'src/ws-handler.js';
export const RQ = mod('src/server/rewind-requests.js'), HUMAN = { kind: 'human' };
/** a section says its own time: the suites were one, of eight and a half seconds */
export const sectionOf = (ok) => async (title, f) => { console.log(title); const t0 = Date.now(); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 700)); } console.log(`    (${Date.now() - t0} ms)`); };

// ── the reader's worker, whose answer with a portion of rows waits from `hold` to `go`, or is another one (`answer`) ──
export const door = { seen: [], hold: null, answer: null };
export const realCall = pool.call.bind(pool);
pool.call = async (op, payload, opts) => {
  if (op !== 'convert') return realCall(op, payload, opts);
  door.seen.push(payload.q);
  if (payload.q.kind === 'rows') { if (door.hold) await door.hold; if (door.answer) return door.answer(payload, opts); }
  return realCall(op, payload, opts);
};
/** a red copy of the short load, as its file: whoever requires that file has the same one */
export const copy = (tag, edits) => MUT.write(SHORT, changed(SHORT, edits, tag), tag, { esm: false });

// ── a conversation of four hundred records whose list begins at its hundredth line ──
export const RECS = chat(400), FROM = 100, AT = 150, SEEN = RECS[395].uuid, LATER = typed(when(460), 'and the lamp?'), ANSWER = said(when(461), 'msg_lamp', 'it hangs');
export const count = (w) => ({ base: w.mm()._leftRows.base, n: w.mm()._leftRows.n });
/** a list a person can press on; the names and places its cards had before any of them left */
export const able = (w) => {
  w.wrote = []; Object.assign(w.session, { mode: 'chat', pty: { write: (s) => { w.wrote.push(JSON.parse(s)); } } });
  w.was = new Map(); w.list().forEach((m, i) => { if (Number.isInteger(m.srcLine) && !w.was.has(m.srcLine)) w.was.set(m.srcLine, { id: m.id, at: w.mm().posOf(i) }); });
  return w;
};
export const short = async (recs = RECS, from = FROM) => able(await loaded(recs, { from }));
export const idAt = (w, line) => { const rows = w.mm()._leftRows, held = w.was.get(line); if (held) return held.id; for (let i = 0; i < (rows ? rows.n : 0); i++) if (rows.recordLine(i) === line) return rows.idOf(i); return 'none'; };
export const dry = (w, line, more = {}) => RQ.requestRewind({ session: w.session, msgId: idAt(w, line), lastSeenUuid: SEEN, by: HUMAN, dryRun: true, ...more });
