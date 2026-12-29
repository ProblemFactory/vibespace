'use strict';
// HOW OFTEN ONE IS SENT TO THE TERMINAL (row B-1c52: the third mode, Chat (interactive); 主开发 r19194 D): the number that says whether the mode's next
// parts are worth building. A sum and nothing else: by the version of Claude Code, by the kind of act and by the answer's code. No conversation, no time, no
// word; the last five versions and no more. One small file of this hub (data/interactive-counts.json) through the store writer, read at its first use:
// where nobody uses the mode there is none. Shown in the Diagnostics (src/lib/interactive-box.js countsSection), sent nowhere.
//   an act of a person   say · stop · take-back · answer · let-go · page (one that stands before a start), once, by the answer it came to ('ok', or why not; 'page': a page of the program's own opened behind it)
//   'terminal'           an ask that had a card and was answered on the program's own screen: 'person' (somebody took it there) or 'hub' (this hub let it go there: its hour was over, or such asks go there by now)
const fs = require('fs'), path = require('path');
const SH = require('../store-hold.js');

const VERSIONS = 5, LOOK_MS = [0, 3000, 20000], ACTS = new Set(['say', 'stop', 'take-back', 'answer', 'let-go', 'page', 'terminal']), CODE = /^[a-z][a-z-]{0,30}$/, VERSION = /^\d+\.\d+\.\d+$/;
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const valid = (v) => plain(v) && v.v === 1 && Array.isArray(v.versions) && v.versions.every((x) => plain(x) && typeof x.version === 'string' && plain(x.acts));
/** one more → the table anew. `versions` = in the order they were first counted; the oldest goes. PURE */
function added(table, version, act, code) {
  const v = VERSION.test(version || '') ? version : '', list = table.versions.some((x) => x.version === v) ? table.versions : [...table.versions, { version: v, acts: {} }].slice(-VERSIONS);
  return { v: 1, versions: list.map((x) => (x.version !== v ? x : { ...x, acts: { ...x.acts, [act]: { ...(x.acts[act] || {}), [code]: ((x.acts[act] || {})[code] || 0) + 1 } } })) };
}

/** `writer` omitted = the hub's store writer, off the loop · `rowsOf(session, words)` = the last rows of its conversation's file: each names the version that wrote it */
function create({ dataDir, writer, log = console, rowsOf = (s) => require('./terminal-cards.js').lastRows(s, ['"version":"'], { most: 256 * 1024 }), lookMs = LOOK_MS } = {}) {
  const file = path.join(dataDir, 'interactive-counts.json'); let cache = null, begun = false, sent = false;   // `sent`: a message went in since this hub began, whether its sum stands already or not
  const hold = SH.create({ file, valid, log, writer: writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer, onLift: (v) => { cache = valid(v) ? v : { v: 1, versions: [] }; }, onSaid: (h) => { log.warn(`[interactive] ${h.file} still cannot be read (${h.kind}${h.code ? `, ${h.code}` : ''}): nothing is counted until it can, and nothing is written over it`); } });
  const table = () => { if (cache) return cache; if (!begun) { begun = true; hold.readAtStart(); } const v = hold.answer(); hold.takeText(); return (cache = v === undefined ? { v: 1, versions: [] } : v); };
  /** which Claude Code this conversation runs, by the rows that this run wrote into its own file (an earlier one may have been of another version). The first act stands there a moment later; '' = nobody knows. A run never changes it */
  async function versionOf(session) {
    const I = session._interactive, since = Number(session.createdAt) || 0;
    for (const ms of lookMs) {
      if (I.version) return I.version; if (ms) await new Promise((r) => { setTimeout(r, ms).unref?.(); });
      const v = (await rowsOf(session).catch(() => [])).filter((r) => r && VERSION.test(r.version || '') && Date.parse(r.timestamp) >= since).at(-1); if (v) return (I.version = v.version);
    }
    return '';
  }
  async function note(session, act, code) {
    if (!session || !session._interactive || !ACTS.has(act) || !CODE.test(code || '')) return; if (act === 'say' && code === 'ok') sent = true; const version = await versionOf(session);
    try { const next = added(table(), version, act, code); hold.owe(next, { name: 'interactive-counts.write', bytes: (v) => JSON.stringify(v) }); cache = next; } catch { cache = null; }   // (held, or a file stands there now that was not there: what its keeper has is read again at the next one. It says a hold once itself; a count is worth no more words)
  }
  /** …for a page that asks: off the loop, and where nothing was counted since this hub began nothing is begun either */
  const read = () => fs.promises.readFile(file, 'utf8').then(JSON.parse), some = (t) => t.versions.some((x) => plain(x.acts.say) && x.acts.say.ok > 0);
  async function shown() { if (begun) { try { return table(); } catch { return null; } } const v = await read().catch(() => null); return valid(v) ? v : null; }
  /** HAS NOBODY EVER SENT A MESSAGE IN THIS FORM HERE, by these sums → true: who opens it now is told once what is different. A sum that cannot be read says nothing: false */
  async function first() { if (sent) return false; if (begun) { try { return !some(table()); } catch { return false; } } try { const v = await read(); return valid(v) && !some(v); } catch (e) { return !!e && e.code === 'ENOENT'; } }
  return { file, note, shown, first, stop: () => { try { hold.stop(); } catch { } } };
}
let one = null;
const configure = (o) => (one = create(o)), shared = () => one;
module.exports = { VERSIONS, added, create, configure, shared };
