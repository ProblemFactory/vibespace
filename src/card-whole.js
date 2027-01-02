'use strict';
/**
 * card-whole.js — WORKER: THE CARDS OF A RECORD, WHOLE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A record keeps of what a tool was handed and gave back its first part (src/record-form.js KEEP); the rest stands in the program's own file. A window that is drawn from the record shows each card as it always did, its counts and its pictures too, so the cards of one answer (the newest screen, a page) are read again together:
 * one stretch of the file, from the place in front of the first (the record's `part`) to the next one behind the last, by the reader that a window has. Each is found by its call, or by who said it and when. WHAT IS HANDED OUT IS THAT CARD AND NO OTHER, AS FAR AS IT HAD COME: what was cut of it left a digest in its row (`rest`), and what the row kept has one too (`kept`: a long command whose short answer comes turns later looks the same by the first alone, while it still runs). Where what is read has others it is read
 * on, two places more and then to the end (an answer may come turns later), as long as that is no more than FAR, and then it cannot be had: the file is another one by now. A stretch of more than MOST is not read either.
 * It runs in the thread that reads transcripts (src/transcript-worker.js), and never in the records' own: one of those opens no source, and the other may be busy for minutes.
 */
const FORM = require('./record-form.js');

const MORE = 2, MOST = 32 * 1024 * 1024, FAR = 4 * 1024 * 1024, SID = 'r';
/** is this the card that the row was made of: what the row kept of it, and what it was cut of */
const isIt = (card, want) => { const k = FORM.keptOf(FORM.partsOf(card)); return k.fat > 0 && k.rest === want.rest && FORM.sideOf(k.body) === want.kept; };
const keyOf = (x, native) => (native ? `c ${native}` : `s ${x.role} ${Number(x.ts)}`);

/** …of a list of Codex's files. `files`: as `codexRecordFiles` names them · `wants`: [{ native, role, ts, rest, kept }] · `place`: where it is read from, null: from the beginning · `tills`: the next places behind the last of them */
async function ofRollouts(q) {
  const { files: given, conv, wants, place = null, tills = [] } = q;
  const SOURCE = require('./codex-record-source.js'), ZP = require('./zst-plain.js'), { CodexMessageManager } = require('./codex-message-manager.js'), { codexRefusalOf: refusalOf } = require('./harnesses/model-refusals.js');
  const letGo = ZP.hold(given.map((f) => f.fp)), cards = wants.map(() => null), owed = new Set(wants.keys()); let src = null, moved = false;
  try {
    const plain = []; for (const f of given) { if (ZP.fileIsZst(f.fp)) { await ZP.unpackedHere(f.fp); plain.push({ ...f, fp: ZP.plainJsonlPath(f.fp) }); } else plain.push(f); }
    src = SOURCE.open(plain); const all = src.files, first = place ? Math.max(0, all.findIndex((f) => f.name === place.name)) : 0;
    let most = MOST; for (const till of [...tills.slice(0, MORE + 1), null]) {
      const last = till ? all.findIndex((f) => f.name === till.name) : all.length - 1; if (last < 0) continue;
      const files = all.slice(0, last + 1).map((f, i) => (i === last && till ? { ...f, end: Math.min(f.end, till.start) } : f)), mm = new CodexMessageManager(SID, { threadId: conv, refusalOf });
      if (files.slice(first).reduce((n, f) => n + f.end, 0) - (place ? place.start : 0) > most) { if (owed.size === wants.length) return { no: 'too-much' }; break; }
      try { for (const s of SOURCE.read(files, { from: place })) for (const r of s.records) { try { mm._feedRecord(r, false); } catch { /* a line that the reader throws at costs itself, as in the record */ } } } catch (e) { if (e && (e.code === 'ENOPLACE' || e.code === 'EEARLIER')) { moved = true; break; } throw e; }
      const by = new Map(), names = new Set([...owed].map((i) => keyOf(wants[i], wants[i].native))); for (const c of mm.messages) for (const k of new Set([keyOf(c, c.toolCallId), keyOf(c, null)])) if (names.has(k)) { if (by.has(k)) by.get(k).push(c); else by.set(k, [c]); }
      for (const i of owed) { const c = (by.get(keyOf(wants[i], wants[i].native)) || []).find((x) => isIt(x, wants[i])); if (c) { cards[i] = c; owed.delete(i); } }
      if (!owed.size) break; most = FAR;
    }
    if (!owed.size || (!moved && !place)) return owed.size === wants.length ? { no: 'other' } : { cards };
  } catch (e) { if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return { no: 'no-file' }; throw e; } finally { if (src) src.close(); letGo(); }
  // what comes behind says that something in front of that place was told again, or a card looks otherwise from there (an answer whose call stands in front of it): those are read from the beginning, by the same bounds
  const left = [...owed], r = place ? await ofRollouts({ ...q, wants: left.map((i) => wants[i]), place: null }) : { no: 'moved' }; if (r.cards) left.forEach((i, k) => { cards[i] = r.cards[k]; }); return r.cards || left.length < wants.length ? { cards } : r;
}
const BY = { rollout: ofRollouts };
/** `by`: how the program's files are read (its store's `recordBy`) → { cards: one for each of `wants`, null: that one cannot be had } | { no: why none of them can } */
const wholeOf = async ({ by, ...q }) => (BY[by] ? BY[by](q) : { no: 'no-reader' });
module.exports = { MORE, MOST, FAR, wholeOf };
