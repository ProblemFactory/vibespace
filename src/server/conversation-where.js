'use strict';
/**
 * conversation-where.js — ORCH (row B-333c; 主开发 r19514; lane lg-vault-file): WHAT IS ONE CONVERSATION'S, ASKED BEFORE IT IS DELETED ⇒ kb-file-structure «A CONVERSATION IS DELETED». Every answer here errs to one side: what may be another conversation's is not this one's.
 *   machines    where it stands: this one, each paired machine whose last list names it or that was ever read for it, and the one the page names. The same id on two machines is ONE conversation, and is deleted on both or stays in the list.
 *   family      its ids: its own; those of the helpers it began, which stand in no list; an earlier one that nothing stands under any more, on no machine and in no copy of ours (one with words of its own is a conversation in the list, and is
 *               deleted by itself). And who READS its files: a branch that begins with them.
 *   windows     `mine`: whose last conversation it is, by the best witness there is: the running session, the record of its end, what its wrapper wrote, the folder of dropped files. One that names another program's conversation is none of these, for some
 *               programs choose their ids themselves (`1`). A chat goes on in its window behind a /clear, so a window can have had two: `holders` says of such a one who had it until when, by the lines of the cleared chats, one behind the other, and by the
 *               link of the folder, which changes hands at an upload alone. Only what came in this one's time is taken out of what the two share. '?' = from there on nobody can say whose, and it stays.
 */
const fs = require('fs');
const path = require('path');

const fsp = fs.promises, none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
const list = async (dir) => { try { return await fsp.readdir(dir); } catch (e) { if (none(e)) return []; throw e; } };
const json = async (f) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch (e) { if (none(e) || e instanceof SyntaxError) return null; throw e; } };
const CLEARS = 64, WINDOW = /^sess-[\w-]{1,120}$/, OURS = /^(?:sess|cw)-/, NAMED_BY = ['conversation', 'backendSessionId', 'claudeSessionId', 'threadId', 'conversationId', 'sessionId'];
/** the conversation that a record of ours or a wrapper's side file names (an id of a window is none) */
const convIn = (o) => { for (const k of NAMED_BY) { const v = o && o[k]; if (typeof v === 'string' && v && !OURS.test(v)) return v; } return null; };
/** …and whose a record of the hub's is: one of a branch that never had an id of its own goes by its source's, and is not the source's */
const ownerIn = (o) => (o && o.forkRequested && o.forkSourceId === convIn(o) ? `a branch of ${convIn(o)}` : convIn(o));
const windowOfSock = (sock) => (/^cw-/.test(sock) ? `sess-${sock.slice(3)}` : null), sockOf = (w) => (WINDOW.test(w) ? `cw-${w.slice(5)}` : null);
const unread = (what) => Object.assign(new Error(`${what} is not known now`), { code: 'list_unread' });

/** what its harness says of its program's keeping; null: a program that this hub knows no more (its plugin is gone) */
const storeOf = (program) => { let h = null; try { h = require('../harnesses').get(program); } catch { return null; } return (h && h.store) || null; };

function create({ dataDir, buffersDir, metaDir, activeSessions, of }) {
  const TOMBS = path.join(dataDir, 'exit-tombs'), DROPPED = path.join(dataDir, 'chat-attachments');
  const hosts = () => (of.hosts ? of.hosts() : null);

  /** the paired machines on which one of these ids stands, by all that is known */
  function machinesOf(ids, said = '') { const H = hosts(), out = new Set(H && typeof H.machinesOf === 'function' ? H.machinesOf(ids) : []); if (said) out.add(said); return [...out]; }

  /** does an earlier id stand for itself? Not known counts as yes */
  async function standsAlone(program, id) {
    const store = storeOf(program); if (!store || !store.ownFiles || typeof store.dropOwn === 'function') return true;   // nobody can say of such a program that nothing stands
    if (!require('../program-files.js').patternsOf(store.ownFiles, id).length || machinesOf([id]).length) return true;
    if ((await require('../program-files.js').filesHere(store.ownFiles, id, dataDir)).length) return true;
    if ((await list(require('./own-lines-store.js').dirOf(dataDir, program, id))).length) return true;
    for (const s of activeSessions.values()) if (s && (s.backendSessionId === id || s.claudeSessionId === id)) return true;
    const rows = of.rowsHere ? await of.rowsHere() : []; return rows === null || rows.some((r) => r && (r.backendSessionId || r.sessionId) === id);
  }
  /** → { ids, forks: [{ id, name }] }; throws list_unread where the program's files could not be looked through */
  async function family(program, conv, machines = []) {
    const store = storeOf(program), ids = new Set([conv]); let forks = [], helpers = 0;
    if (store && typeof store.relatives === 'function') { const r = await store.relatives([conv], dataDir); if (!r) throw unread('which conversations read these files'); for (const x of [...r.helpers, ...r.taken]) ids.add(x); forks = r.forks; helpers = r.helpers.length; }
    const H = hosts(); if (H && typeof H.helpersOf === 'function') for (const m of machines) for (const x of H.helpersOf(m, [...ids])) if (!ids.has(x)) { ids.add(x); helpers++; }
    const L = of.idChanges && of.idChanges(); if (L && typeof L.earlier === 'function') for (const id of L.earlier(program, conv)) if (!ids.has(id) && !await standsAlone(program, id)) ids.add(id);
    return { ids: [...ids], helpers, forks };
  }

  /** who had a window, and until when, in their order → [[conversation, until], …], the last with Infinity. `last`: whose it is now, where a better witness than the link says so */
  function holdersOf(link, last) {
    const C = of.clearedLines ? of.clearedLines() : null, before = (id) => (C && typeof C.beforeId === 'function' ? C.beforeId(id) : null);
    const out = link ? [...(Array.isArray(link.was) ? link.was.filter((x) => x && typeof x.tx === 'string' && Number(x.until) > 0).map((x) => [x.tx, Number(x.until)]) : []), ...(convIn({ conversation: link.tx }) ? [[link.tx, Infinity]] : [])] : [];
    if (!out.length) { if (!last) return []; out.push([last, Infinity]); }
    /** the clears from `id` back to `to` (null: as far as they go) → [[conversation, until], …], the oldest first; null: they do not lead there */
    const back = (id, to) => { const rows = []; for (let b = before(id); b && rows.length < CLEARS && b.id !== id && !rows.some(([c]) => c === b.id); b = before(b.id)) { rows.unshift([b.id, b.at]); if (b.id === to) return rows; } return to === null ? rows : null; };
    if (last && out.at(-1)[0] !== last) { const rows = back(last, out.at(-1)[0]); out.splice(-1, 1, ...(rows ? [...rows, [last, Infinity]] : [['?', Infinity]])); }   // (cleared since the last upload; or gone over to another one by a road that no line tells)
    for (let i = 1; i < out.length; i++) { const b = before(out[i][0]), from = i > 1 ? out[i - 2][1] : 0; if (b && b.id === out[i - 1][0] && b.at < out[i - 1][1] && b.at > from) out[i - 1][1] = b.at; }   // (the clear came before the upload that told the link)
    if (out[0][0] !== '?') out.unshift(...back(out[0][0], null).filter(([c, at]) => at < out[0][1] && !out.some(([x]) => x === c)));
    return out;
  }
  /** → { mine: [windows], holders: { window: [[conversation, until], …] }, runs: { window: [the name its program's run has on a paired machine, where that is not the window's own] } }: see above */
  async function windowsOf(ids, program = null) {
    const said = new Map(), runs = {}, has = (id) => ids.includes(id), whose = (conv, o) => (conv && program && o && typeof o.backend === 'string' && o.backend && o.backend !== program ? `${conv} of ${o.backend}` : conv);
    const tells = (w, rank, name, o) => { const conv = whose(name, o); if (!conv || !WINDOW.test(String(w))) return; const c = said.get(w); if (!c || rank < c.rank) said.set(w, { rank, by: new Set([conv]) }); else if (rank === c.rank) c.by.add(conv); };
    const pending = (s) => { try { return require('../claude-lock-capture.js').liveForkPending(s); } catch { return false; } };
    for (const [w, s] of activeSessions) tells(w, 0, pending(s) ? `a branch of ${convIn(s)}` : convIn(s), { backend: (s && s.backend) || 'claude' });
    for (const n of await list(metaDir)) { const m = /^(.+)\.json(?:\.stopped|\.orphan)?$/.exec(n), o = m && await json(path.join(metaDir, n)); if (!o) continue; const w = o.webuiSessionId || windowOfSock(m[1]); tells(w, 1, ownerIn(o), o); if (typeof o.keeperSid === 'string' && o.keeperSid !== w) (runs[w] || (runs[w] = [])).push(o.keeperSid); }
    for (const n of await list(buffersDir)) if (n.endsWith('.json')) { const o = await json(path.join(buffersDir, n)); tells(n.slice(0, -5), 2, convIn(o), o); }
    for (const n of await list(TOMBS)) if (n.endsWith('.meta.json')) { const o = await json(path.join(TOMBS, n)); tells(n.slice(0, -10), 2, convIn(o), o); }
    const holders = {}, links = new Map(); for (const w of await list(DROPPED)) { const o = await json(path.join(DROPPED, w, 'conversation.json')); if (o) { links.set(w, o); tells(w, 3, convIn({ conversation: o.tx }), o); } }
    for (const w of new Set([...said.keys(), ...links.keys()])) {
      const c = said.get(w), h = holdersOf(links.get(w) || null, c && c.by.size === 1 ? [...c.by][0] : null);
      if (h.some(([x]) => has(x)) && h.some(([x]) => !has(x))) holders[w] = h.map(([x, until]) => [x, until === Infinity ? null : until]);
    }
    return { mine: [...said].filter(([, c]) => [...c.by].every(has)).map(([w]) => w), holders, runs };
  }
  /** out of a folder that two conversations had: what was dropped in the time of these → how many; in whose time it was is not known: it stays */
  async function takeOut(w, ids, holders) {
    let n = 0; const root = path.join(DROPPED, w), owner = (t) => { const h = holders.find(([, until]) => until === null || t <= until); return h ? h[0] : null; };
    const walk = async (d) => { for (const name of await list(d)) { const f = path.join(d, name), st = await fsp.lstat(f).catch((e) => { if (none(e)) return null; throw e; }); if (!st || (d === root && name === 'conversation.json')) continue; if (st.isDirectory()) await walk(f); else if (ids.includes(owner(st.mtimeMs))) { await fsp.rm(f, { force: true }); n++; } } };
    await walk(root); return n;
  }
  /** was a file dropped into it that is still there? (what the dialog says of them) */
  async function anyDropped(windows, ids, holders = {}) {
    const its = async (d, mine, top) => { for (const name of await list(d)) { const f = path.join(d, name), st = await fsp.lstat(f).catch(() => null); if (!st || (top && name === 'conversation.json')) continue; if (st.isDirectory() ? await its(f, mine, false) : mine(st.mtimeMs)) return true; } return false; };
    for (const w of new Set([...(windows || []), ...Object.keys(holders)])) { const H = holders[w]; if (await its(path.join(DROPPED, w), (t) => !H || ids.includes((H.find(([, until]) => until === null || t <= until) || [])[0]), true)) return true; }
    return false;
  }
  /** …in seconds, for a paired machine: the stretches in which these had it, each drawn in at a border with another one by MARGIN_S, for that machine's clock is its own → [[from, until], …]; until null: up to now */
  const spansOf = (ids, holders, margin = MARGIN_S) => holders.map(([c, until], i) => (ids.includes(c) ? [i ? Math.ceil(holders[i - 1][1] / 1000) + (ids.includes(holders[i - 1][0]) ? 0 : margin) : 0, until === null ? null : Math.floor(until / 1000) - (ids.includes(holders[i + 1][0]) ? 0 : margin)] : null)).filter((x) => x && (x[1] === null || x[1] > x[0]));
  return { machinesOf, family, standsAlone, windowsOf, takeOut, anyDropped, spansOf, sockOf };
}
const MARGIN_S = 300;
module.exports = { create, storeOf, convIn, ownerIn, sockOf, windowOfSock, WINDOW };
