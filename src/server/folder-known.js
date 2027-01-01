'use strict';
/**
 * THE FOLDERS THAT ARE KNOWN HERE, ON DISK (rows B-f1e6 / B-d4c0, 主开发 r18830 / r18836, lane bl-tests-chrome): data/known-folders.json, one writer. What a known folder stands for is src/folder-brings.js `covers`; who asks is src/server/folder-door.js.
 *
 * A folder is known where a conversation of this instance has run in it, on that machine. Its records are swept by their age and the programs delete their transcripts after a while, so the folders are kept here by themselves: a row a folder,
 * written when a chat has started there. What a row says:
 *   ran            [program]: conversations of these programs ran here as they are, and nobody is asked about it for them. Of one program it says nothing about another, which would take other files of the folder
 *   claude, codex  what the person answered for that program: 'with' its own programs and settings, or 'without'. An answer goes before `ran`. 'ask': the person took it back, so the next chat there is asked about again, whatever ran there
 *   top            it is a repository's own folder (src/folder-brings.js covers)
 *
 * WHAT WAS IN USE BEFORE (`seed`): once a machine, out of what the hub holds of its conversations on the day this list is new (`ran: ['*']` where it does not say of which program). UNTIL A MACHINE IS SEEDED NOTHING IS ASKED ABOUT IT (`ready`), and so where this file cannot be read: a folder somebody works in
 * would be asked about like a strange one.
 */
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { covers } = require('../folder-brings.js');
const TRAIL = require('./trail.js'), WHO = require('./who-acts.js'), { K } = require('../trail.js');   // the book of decisions: what was answered about a folder, by whom

const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.folders);
/** this many folders are kept; the ones used the longest ago go first */
const ROWS_MAX = 20000, HOW = Object.freeze(['with', 'without']), SAID = Object.freeze([...HOW, 'ask']);
/** every field of a row but these is a program, with the person's answer for it: a line of the book each (test-architecture §116) */
const OF_ROW = Object.freeze(['dir', 'host', 'ran', 'top', 'at']), answersIn = (r) => Object.keys(r).filter((k) => !OF_ROW.includes(k) && SAID.includes(r[k]));
const ranBy = (r, agent) => Array.isArray(r.ran) && (r.ran.includes('*') || r.ran.includes(agent));
const keyOf = (host, dir) => `${host || ''}\0${dir}`;
const isRow = (r) => !!r && typeof r === 'object' && typeof r.dir === 'string' && !!r.dir && (r.host === undefined || typeof r.host === 'string');

function create({ dataDir, writer = null, now = Date.now, log = (l) => console.warn(l), trail = null, rowsMax = ROWS_MAX } = {}) {
  if (!dataDir) throw new Error('folder-known: dataDir is required');
  const FILE = path.join(dataDir, 'known-folders.json'), rows = new Map(), odd = [], W = () => writer || require('../store-writer.js').storeWriter();
  const book = () => trail || TRAIL.of(dataDir, { writer, log }), keyFor = (r, agent) => K.folderProgram(r.host || '', r.dir, agent);
  let seeded = {};
  const take = (doc) => {
    if (!doc) return; seeded = { ...(doc.seeded && typeof doc.seeded === 'object' ? doc.seeded : {}), ...seeded };
    for (const r of doc.folders) { if (!isRow(r)) { odd.push(r); continue; } const k = keyOf(r.host, r.dir), had = rows.get(k); rows.set(k, had ? { ...r, ...had } : { ...r }); }
  };
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'known_folders_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its list of the folders that are in use right now (${h.code}); it reads it again by itself every few minutes. Until then a chat in a new folder starts without a question about it, and nothing is written over the list`,
    log: (s) => log('[folders] ' + s),
    onLift: (v) => { const heard = rows.size > 0; take(v); if (heard) land(); trailBegins().catch(() => { }); },
  });
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  take(readStore());
  const docOf = () => JSON.stringify({ v: 1, seeded, folders: [...odd, ...rows.values()] });
  function land(urgent = false) {
    if (hold.held()) return false;
    if (rows.size > rowsMax) {
      const gone = [...rows].sort((a, b) => (a[1].at || 0) - (b[1].at || 0)).slice(0, rows.size - rowsMax); for (const [k] of gone) rows.delete(k);
      book().note({ act: 'folder-program', sets: gone.flatMap(([, r]) => answersIn(r).map((a) => ({ k: keyFor(r, a), from: r[a], to: null, fell: true }))), by: WHO.hub('list-full') });
    }
    try { W().dirty(FILE, { name: 'known-folders.write', mode: 0o600, makeDir: true, ...(urgent ? { urgent: true } : {}), ...hold.firstLanding(), produce: docOf, onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); } }); return true; }
    catch (e) { log(`[folders] the list was not handed to the store writer (${(e && (e.code || e.name)) || 'an error'}): it stands in memory`); return false; }
  }
  const DAY = 24 * 3600 * 1000;
  /** THE ANSWERS AS THEY STAND, held against the book of decisions (server.js, once a start's steps are over; the lift of a hold): the first time they are said once, with the time they have; later what stands otherwise. Who gave one before that is not written down here */
  const trailBegins = () => (hold.held() ? Promise.resolve({ ok: false, code: 'store_unreadable' }) : book().held('folders', () => ({ standing: [...rows.values()].flatMap((r) => answersIn(r).map((a) => [keyFor(r, a), r[a], Number(r.at) || 0, ''])) }), { act: 'folder-program' }));
  /** the row that says something of a place for a program → { row, how: 'with' | 'without' | 'ask' | 'known' } | null (`of` below) */
  function saysOf({ host = '', place, agent, sep = '/' }) {
    const near = [...rows.values()].filter((r) => (r.host || '') === (host || '') && covers(r, place, place.home || '', sep)).sort((a, b) => b.dir.length - a.dir.length), exact = (r) => r.dir === (place.root || place.folder), as = (row, how = row[agent]) => ({ row, how });
    const said = near.filter((r) => r[agent] === 'without' || (r[agent] === 'with' && covers(r, place, place.home || '', sep, false))), own = said.find(exact) || near.find((r) => r[agent] === 'ask' && exact(r)); if (own) return as(own);
    const ran = near.find((r) => ranBy(r, agent) && covers(r, place, place.home || '', sep, false)); return ran ? as(ran, 'known') : said.length ? as(said[0]) : null;
  }
  return {
    /** may anybody be asked about a folder of this machine yet? */
    ready: (host = '') => !hold.held() && !!seeded[host || ''],
    /** WHAT IS KNOWN OF A PLACE for a program → 'with' | 'without', the person's answer · 'known', conversations ran there · null. `place`: { folder, named?, root, home } (src/folder-brings.js covers). The answer about the nearest folder counts.
     *  A YES IS FOR THAT VERY FOLDER outside of a repository, as a conversation that ran there is: it says nothing of what is unpacked below it later. «Without» goes on for what lies below. 'ask': the person took the answer back */
    of(x) { const v = saysOf(x); return v && v.how !== 'ask' ? v.how : null; },
    /** …the person's answer that counts there, and which folder it was given for → { how: 'with' | 'without' | 'ask', dir, top } | null */
    answerAt(x) { const v = saysOf(x); return v && v.how !== 'known' ? { how: v.how, dir: v.row.dir, top: v.row.top === true } : null; },
    /** the folders below it, in no repository of their own, for which the person said «without»: a yes that the program keeps for the upper one counts in them as well → [dir] */
    refusedBelow: ({ host = '', place, agent, sep = '/' }) => [...rows.values()].filter((r) => (r.host || '') === (host || '') && r[agent] === 'without' && r.top !== true && r.dir !== place.folder && covers({ dir: place.root || place.folder }, { folder: r.dir }, place.home || '', sep)).map((r) => r.dir).sort(),
    /** conversations of that program ran in this very folder, and nobody has answered anything about it */
    runsIn: ({ host = '', dir, agent }) => { const r = rows.get(keyOf(host, dir)); return !!r && ranBy(r, agent) && !r[agent]; },
    /** the person's answer about it, for that program → { how: 'with' | 'without' | 'ask', top } | null */
    answerOf: ({ host = '', dir, agent }) => { const r = rows.get(keyOf(host, dir)); return r && SAID.includes(r[agent]) ? { how: r[agent], top: r.top === true } : null; },
    /** a chat of that program has started in it, as it is */
    ran({ host = '', dir, agent, top = false }) {
      const k = keyOf(host, dir), had = rows.get(k); if (!dir || !agent || (had && ranBy(had, agent) && now() - (had.at || 0) < DAY)) return;
      rows.set(k, { ...(had || { dir, ...(host ? { host } : {}) }), ran: [...new Set([...((had && had.ran) || []), agent])], ...(top ? { top: true } : {}), at: now() }); land();
    },
    /** the person's answer about it, or 'ask', which takes it back → is it on the disk (not waited for longer than the drive answers: src/store-writer.js, `press`). An answer counts in memory all the same, for the start it was given for; one that was to be taken back stands as it did */
    async answered({ host = '', dir, agent, how, top = false }) {
      if (!SAID.includes(how) || !dir) return false; const k = keyOf(host, dir), was = rows.get(k), is = { ...(was || { dir, ...(host ? { host } : {}) }), [agent]: how, ...(top ? { top: true } : {}), at: now() };
      rows.set(k, is); const from = (was && SAID.includes(was[agent]) && was[agent]) || null, [line] = from === how ? [] : book().note({ act: 'folder-program', sets: [{ k: keyFor(is, agent), from, to: how }] }); let ok = land(true); if (ok) { try { ok = (await W().durable(FILE, { press: true })) !== false; } catch { ok = false; } }
      if (!ok && how === 'ask' && was && rows.get(k) === is) { rows.set(k, was); land(); if (line) book().note({ act: 'folder-program', sets: [{ k: keyFor(is, agent), from: how, to: from }], by: WHO.hub('not-saved'), how: 'not-saved', of: line.n }); } return ok;
    },
    /** once a machine: the folders its conversations ran in before this list was there. `ran`: [{ dir, agent? }] */
    seed(host, ran) {
      const h = host || ''; if (hold.held() || seeded[h]) return false; let n = 0;
      for (const { dir: d, agent } of ran) { if (typeof d !== 'string' || !d) continue; const k = keyOf(h, d), had = rows.get(k), by = agent || '*'; if (!had) n++; if (!had || !ranBy(had, by)) rows.set(k, { ...(had || { dir: d, ...(h ? { host: h } : {}), at: now() }), ran: [...((had && had.ran) || []), by] }); }
      seeded = { ...seeded, [h]: now() }; land(true); log(`[folders] ${n} folder(s) of ${h ? 'a machine' : 'this machine'} that conversations ran in before are known`); return true;
    },
    trailBegins, held: () => hold.held(), size: () => rows.size, stop() { hold.stop(); },
  };
}

let one = null;
const install = (store) => { one = store; return store; }, installed = () => one;
module.exports = { create, install, installed, ROWS_MAX, OF_ROW };
