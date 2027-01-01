'use strict';
/**
 * deleted-list.js — ORCH (row B-333c; 主开发 r19476, r19514; lane lg-vault-file): THE CONVERSATIONS A PERSON HAS DELETED, AND WHAT IS STILL OWED OF IT ⇒ kb-file-structure «A CONVERSATION IS DELETED». data/deleted-conversations.json, one writer.
 *   `gone`   a digest of each id with the program and the day, the newest MOST: no name, no path, no word. Who would write such a one back asks here first: the search's walk, the lists of a machine, the copies of its transcripts, a message or a wake
 *            for it, a layout, a window's late keep. An act that names it is on the disk BEFORE anything is taken away, so a hub that dies in the middle goes on with it at its next start.
 *   `owed`   an act that is not over: its ids, its windows and the places that are left, by their names in src/delete-places.js. It goes once nothing is left of it.
 * HELD (the file cannot be read, src/store-read-hold.js): nothing is written over it and no deletion begins; who asks meanwhile is told what this process knows.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');

const FILE_NAME = 'deleted-conversations.json', MOST = 20000, OWED_MOST = 200, LAND_MS = 15000, LATE_MS = 3600000;
const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.gone) && Array.isArray(v.owed);
const digestOf = (id) => crypto.createHash('sha256').update(`deleted\0${id}`).digest('hex').slice(0, 32);
const list = (x, most = 200) => (Array.isArray(x) ? [...new Set(x.filter((v) => typeof v === 'string' && v && v.length <= 500))].slice(0, most) : []);
const mapOf = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
/** an act as it stands on the disk → itself, or null: of a form this version does not know (it stays in the file, and nobody goes on with it) */
const actOf = (a) => (a && typeof a === 'object' && typeof a.key === 'string' && typeof a.program === 'string' && typeof a.conv === 'string' ? { key: a.key, program: a.program, conv: a.conv, ids: list(a.ids), windows: list(a.windows, 2000), host: typeof a.host === 'string' ? a.host : '', hosts: list(a.hosts), holders: mapOf(a.holders), runs: mapOf(a.runs), own: a.own === true, at: Number(a.at) || 0, left: list(a.left), ...(typeof a.why === 'string' ? { why: a.why } : {}) } : null);

function create({ dataDir, writer = null, log = (l) => console.warn(l), now = Date.now } = {}) {
  if (!dataDir) throw new Error('deleted-list: dataDir is required');
  const FILE = path.join(dataDir, FILE_NAME), W = () => writer || require('../store-writer.js').storeWriter();
  const going = new Map();   // id → how many acts have it: two may share an earlier one. the ids of an act that is under way in this process: no start goes on with one (startHeld)
  let gone = new Map(), owed = new Map(), odd = [];   // digest → { at, program } · the act's key → the act · acts of another form
  const take = (v) => {
    for (const r of (v && v.gone) || []) if (Array.isArray(r) && typeof r[0] === 'string' && !gone.has(r[0])) gone.set(r[0], { at: Number(r[1]) || 0, program: String(r[2] || '') });
    for (const a of (v && v.owed) || []) { const x = actOf(a); if (!x) odd.push(a); else if (!owed.has(x.key)) owed.set(x.key, x); }
  };
  const lifted = [];
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'deleted_unread', aside: (mark) => `${FILE}.corrupt-${mark}`,
    words: (h) => `VibeSpace cannot read its list of deleted conversations right now (${h.code}); it reads it again by itself every few minutes. Nothing is written over it, and no conversation is deleted until then`,
    log: (s) => log(`[deleted] ${s}`),
    onLift: (v) => { take(v); for (const fn of lifted) { try { fn(); } catch (e) { log(`[deleted] who waited for the list was not asked again (${(e && e.code) || 'an error'})`); } } },
  });
  { let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; } const a0 = SR.storeAnswer(read, { valid: SHAPE }); if (hold.start(a0) === 'data') take(a0.value); }
  const docOf = () => JSON.stringify({ v: 1, gone: [...gone].map(([d, r]) => [d, r.at, r.program]), owed: [...owed.values(), ...odd] });
  /** as it stands now, on the disk → a promise: true once it landed; false: refused, or late (it stays owed to the disk) */
  function land({ press = false } = {}) {
    if (hold.held()) return Promise.resolve(false);
    try { const w = W(); w.dirty(FILE, { name: 'deleted-conversations.write', mode: 0o600, makeDir: true, urgent: true, rank: 0, ...hold.firstLanding(), produce: docOf, onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); } }); return Promise.resolve(w.durable(FILE, { timeoutMs: LAND_MS, press })).then((ok) => !!ok, () => false); }
    catch (e) { log(`[deleted] the list was not handed to the store writer (${(e && e.code) || 'an error'}): it stands in memory`); return Promise.resolve(false); }
  }
  return {
    file: FILE, held: () => hold.held(), words: () => (hold.held() ? hold.words() : ''), whenRead(fn) { lifted.push(fn); },
    /** was this conversation deleted? (`program` null: its asker does not know it) */
    hasDigest: (d) => gone.has(d),   // (whoever keeps no ids: src/record-store.js `who`)
    isGone(id, program = null, within = Infinity) { const r = gone.size && typeof id === 'string' && id ? gone.get(digestOf(id)) : null; return !!r && (!program || !r.program || r.program === program) && now() - r.at <= within; },
    /** an act begins: on the disk before anything is taken away → the act as it is noted; false: it is not there, and nothing may be */
    async begin(act) {
      const a = actOf(act); if (!a || hold.held()) return false;
      const was = owed.get(a.key), both = (k) => [...new Set([...a[k], ...was[k]])]; if (!was && owed.size >= OWED_MOST) return false;
      const mine = was ? { ...a, ids: both('ids'), windows: both('windows'), hosts: both('hosts'), left: both('left'), holders: { ...was.holders, ...a.holders }, runs: { ...was.runs, ...a.runs } } : a; owed.set(a.key, mine);   // what an earlier act of it owes still is owed by this one
      if (await land({ press: 2 })) return { ...mine };   // (a person waits, and what does not land is taken back: a drive that is silent for two looks ends it)
      if (owed.get(a.key) === mine) { if (was) owed.set(a.key, was); else owed.delete(a.key); land(); }
      return false;
    },
    /** nothing brings it back from here on: its program's own file is gone, or it has none */
    mark(act) { for (const id of act.ids) { const d = digestOf(id); gone.delete(d); gone.set(d, { at: now(), program: act.program }); } while (gone.size > MOST) gone.delete(gone.keys().next().value); return land(); },
    /** what is left of an act by now: [] ends it */
    left(key, places, why = '', { own } = {}) { const a = owed.get(key); if (!a) return Promise.resolve(true); if (places.length) owed.set(key, { ...a, ...(own === undefined ? {} : { own: own === true }), left: places.slice(), why }); else owed.delete(key); return land(); },
    /** an act is under way (`on`), or over: a start that comes meanwhile is refused, one that came before is met by who begins the act */
    going(ids, on) { for (const id of ids) { const n = (going.get(id) || 0) + (on ? 1 : -1); if (n > 0) going.set(id, n); else going.delete(id); } },
    /** …or its own files are still owed: a hub that was stopped between the note and the files goes on with it soon */
    isGoing: (id) => going.has(id) || [...owed.values()].some((a) => a.own && a.left.includes('program-files') && a.ids.includes(id)),
    /** somebody brought it back, its program's file stands again, and it is begun; or a program gave a new conversation that id: it is no deleted one any more, and what was still owed of the old one is not taken from it */
    back(id) { let was = gone.delete(digestOf(id)); for (const [k, a] of [...owed]) if (a.ids.includes(id)) { owed.delete(k); was = true; } return was ? land() : Promise.resolve(true); },
    owed: () => [...owed.values()].map((a) => ({ ...a, ids: a.ids.slice(), windows: a.windows.slice(), left: a.left.slice() })),
    size: () => gone.size,
    stop() { hold.stop(); },
  };
}

// THE HUB'S ONE LIST: installed at its start, before the first store that asks it; none (a store built alone, a worker): nothing was deleted
let current = null;
const install = (s) => { current = s; return s; };
const isGone = (id, program = null) => !!current && current.isGone(id, program), digestGone = (d) => !!current && current.hasDigest(d);
/** …within the last hour: what was on its way as it went */
const goneLately = (id, program = null) => !!current && current.isGone(id, program, LATE_MS);
/** …marked behind that moment: who began to look before it may have seen it still */
const goneSince = (id, program, at) => !!current && current.isGone(id, program, Math.max(0, Date.now() - at));
/** A CONVERSATION THAT BEGINS HERE (this hub started its program, with nothing to go on with) and is given the id of a deleted one, by a program that counts its ids from one: a new one, and no deleted one */
const bornHere = (session, id) => { if (current && session && session._bornHere === true && current.isGone(id, session.backend || 'claude')) current.back(id); };
/** A START THAT GOES ON WITH IT, OR FORKS IT (src/ws-create.js) → null, or 'gone' (deleted) · 'going' (being deleted now) */
const startHeld = (id, program = null) => (!current || typeof id !== 'string' || !id ? null : current.isGone(id, program) ? 'gone' : current.isGoing(id) ? 'going' : null);
/** …of a key as the stores by a conversation's name have it: `<program>:<id>` */
const keyGone = (key) => { const k = String(key || ''), i = k.indexOf(':'); return i > 0 && isGone(k.slice(i + 1), k.slice(0, i)); };

module.exports = { create, install, installed: () => current, isGone, digestGone, goneLately, goneSince, bornHere, startHeld, keyGone, digestOf, FILE_NAME, MOST };
