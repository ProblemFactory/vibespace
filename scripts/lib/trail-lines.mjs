// THE BOOK OF DECISIONS AS A SUITE READS IT (data/trail.jsonl; src/trail.js, src/server/trail.js): the lines that are on the disk and those of the writer's queue, each number once, in their order.
//   linesIn(dir | grants store)   the lines as they are
//   auditOf(dir | grants store)   …in the form of the record of the grants before it (one of each row a line names: { at, by, op, door, resource, to, except, … }), for the suites that ask what a write changed. `by` is the word the
//                                 writer handed on where nobody was minted (`said`) and for VibeSpace's own act, else the author's kind
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), T = require('../../src/trail.js'), TRAIL = require('../../src/server/trail.js'), { HUB_WORDS } = require('../../src/server/who-acts.js');

export function linesIn(at, { settle = true } = {}) {   // `settle: false`: as they stand now, the lists of the store not written for it
  const g = at && typeof at === 'object' ? at : null, dir = g ? g.dataDir : at; if (settle && g) g.landNow();
  let text = ''; try { text = fs.readFileSync(path.join(dir, 'trail.jsonl'), 'utf8'); } catch { /* no line yet */ }
  const by = new Map(); for (const raw of [...text.split('\n'), ...(g && g.trail ? g.trail : TRAIL.of(dir)).pending().join('\n').split('\n')]) { const l = raw && raw.trim() ? T.readLine(raw) : null; if (l && !by.has(l.n)) by.set(l.n, l); }
  return [...by.values()].sort((a, b) => a.n - b.n);
}
/** what a set says of one principal, in the old record's word («this group only» is a word of its own there) */
const wordOf = (by) => (by.kind === 'hub' ? (Object.entries(HUB_WORDS).find(([, rule]) => rule === by.id) || [by.id])[0] : by.said || by.kind), named = (who, v) => (v && v.only === true ? `${who} (only)` : who), UNREAD = '(unread) ';
export function auditOf(at, how) {
  const stands = new Map(), out = [];
  for (const l of linesIn(at, how).filter((x) => x.act === 'grant' && !x.old)) {
    const rows = new Map(), its = (p) => { const k = `${p.door}\0${p.resource}`; if (!rows.has(k)) rows.set(k, { at: l.at, n: l.n, by: wordOf(l.by), door: p.door, resource: p.resource, to: { added: [], removed: [] }, except: { added: [], removed: [] }, dropped: [], stays: false }); return rows.get(k); };
    for (const s of l.sets) {
      const p = T.partsOf(s.k), r = its(p), k = `${p.door}\0${p.resource}`, now = stands.get(k) || stands.set(k, new Set()).get(k); if (s.to === null) now.delete(s.k); else now.add(s.k);
      if (JSON.stringify(s.from) === JSON.stringify(s.to)) { r.stays = true; continue; }
      if (p.head === 'block') { r.blocks = r.blocks || { added: [], removed: [] }; (s.to === null ? r.blocks.removed : r.blocks.added).push(p.who); continue; }
      const side = p.head === 'grant' ? r.to : r.except, was = s.from === null ? null : named(p.who, s.from), is = s.to === null ? null : named(p.who, s.to); if (was === is) continue;
      if (p.head === 'except' && is === null && l.how === 'repaired') r.dropped.push(p.who.startsWith(UNREAD) ? p.who.slice(UNREAD.length) : p.who);
      if (was !== null && !p.who.startsWith(UNREAD)) side.removed.push(was); if (is !== null) side.added.push(is);
    }
    for (const [k, r] of rows) {
      const { dropped, stays, ...row } = r, rule = l.by.kind === 'hub' ? l.by.id : '', many = dropped.filter((x) => !/^and \d+ more$/.test(x)), more = dropped.filter((x) => /^and \d+ more$/.test(x)).reduce((n, x) => n + Number(x.split(' ')[1]), 0) + Math.max(0, many.length - 20);
      const op = stays && !row.to.removed.length && !row.except.removed.length ? 'kept' : rule === 'gone-for-good' ? 'gone-ended' : rule === 'left-out-along' ? 'leave-out-along' : (stands.get(k) || new Set()).size ? 'set' : 'remove';
      out.push({ ...row, op, ...(l.how ? { why: l.how === 'not-saved' ? 'not-landed' : l.how } : {}), ...(l.how === 'repaired' ? { repaired: { dropped: [...many.slice(0, 20), ...(more ? [`and ${more} more`] : [])] } } : {}) });
    }
  }
  return out;
}
/** all of them as text, for a leg that looks for a word that must not stand in it */
export function textIn(at) { return linesIn(at).map((l) => JSON.stringify(l)).join('\n'); }
