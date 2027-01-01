'use strict';
/**
 * conversation-delete-wiring.js — ORCH (row B-333c; 主开发 r19514; lane lg-vault-file): WHO TAKES A DELETED CONVERSATION AWAY FROM EACH PLACE. The places and their order: src/delete-places.js; the act: src/server/conversation-delete.js. Here each row of that table
 * has the store that keeps it, asked by one word of its own (`dropConversation`), in its own guard: null from a store = its file is held unread, so it is owed.
 * What is this conversation's at all (its ids, its windows, the machines it stands on): src/server/conversation-where.js.
 */
const fs = require('fs');
const path = require('path');
const RC = require('../remote-command.js');
const DP = require('../delete-places.js');
const DEL = require('./conversation-delete.js');
const WHERE = require('./conversation-where.js');
const { WRAPPER_FILE_KINDS } = require('./wrapper-files.js');

const fsp = fs.promises, none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
const list = async (dir) => { try { return await fsp.readdir(dir); } catch (e) { if (none(e)) return []; throw e; } };
const names = (o, ids) => !!o && typeof o === 'object' && ids.includes(WHERE.ownerIn(o));
const json = async (f) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch (e) { if (none(e) || e instanceof SyntaxError) return null; throw e; } };
const held = (r) => (r === null ? { left: 'held' } : r === false || r === 0 ? { none: true } : { went: r === true ? 1 : r });
/** several answers as one: what is left first, else what went */
const all = (rs) => rs.find((r) => r && r.left) || (rs.some((r) => r && r.went) ? { went: rs.reduce((n, r) => n + (r && r.went || 0), 0) } : { none: true });

/** a paired machine's clock is its own · a list of conversations older than this says nothing of who runs one now (src/routes/sessions.js listAnew: one that was read a moment ago is not read again) */
const CLOCKS_MS = 300000, LIST_OLD_MS = 15000, UNSAID_MS = 30 * 60000, SAY_MS = 8000, RECORDS_MS = 10000, WINDOWS_A_CALL = 200;
/** on a paired machine, under ~/.vibespace: $g = the runs whose output goes, $s = the windows' dropped files, each `window:from:until` in seconds, or `window:all:` */
const LEFT_THERE = `n=0; cd -- "$HOME"/.vibespace 2>/dev/null || { printf '@@VS-GONE 0\\n'; exit 0; }; for w in $g; do for p in "run/$w".* "run/cw-\${w#sess-}".* "agentd/state/sessions/$w".*; do [ -e "$p" ] && rm -rf -- "./$p" && n=$((n+1)); done; done; `
  + `for r in $s; do w=\${r%%:*}; r=\${r#*:}; a=\${r%%:*}; b=\${r#*:}; d="chat-attachments/$w"; [ -d "$d" ] || continue; if [ "$a" = all ]; then rm -rf -- "./$d" && n=$((n+1)); else k=$(find "$d" -type f | while IFS= read -r p; do t=$(stat -c %Y -- "$p" 2>/dev/null || stat -f %m -- "$p" 2>/dev/null); [ -n "$t" ] && [ "$t" -ge "$a" ] && { [ -z "$b" ] || [ "$t" -le "$b" ]; } && rm -f -- "$p" && echo x; done | wc -l); n=$((n+k)); fi; done; printf '@@VS-GONE %s\\n' "$n"`;
/** the Stage's store (src/lib/stage-manager.js): the windows bound to it, its place among the last ones, and who stands on the stage → was there anything */
function offStage(st, keys) {
  let n = 0; const all1 = st.getAll(), parsed = (k) => { try { return JSON.parse(all1[k] || 'null'); } catch { return null; } };
  for (const k of Object.keys(all1)) if (k.startsWith('ws:') && keys.has(k.slice(3))) { st.delete(k, null); n++; }
  const hero = parsed('hero'), lru = parsed('lru'); if (hero && keys.has(hero.key)) { st.delete('hero', null); n++; }
  if (Array.isArray(lru) && lru.some((k) => keys.has(k))) { st.set('lru', JSON.stringify(lru.filter((k) => !keys.has(k))), null); n++; }
  return n;
}

/** `of` = the hub's own stores, each a function that answers it (some are built late) */
function wire({ dataDir, buffersDir, metaDir = path.join(dataDir, 'session-meta'), activeSessions, of, list: deleted, told, log = (l) => console.warn(l) }) {
  const TOMBS = path.join(dataDir, 'exit-tombs'), FRAMES = path.join(dataDir, 'chat-frames'), AGENTD = path.join(dataDir, 'agentd'), HANDED = path.join(buffersDir, 'handed'), KEPT = path.join(dataDir, 'rewind-kept'), DROPPED = path.join(dataDir, 'chat-attachments');
  const W = () => require('../store-writer.js').storeWriter();
  const rm = async (f) => { try { W().forget(f); } catch { /* none of its */ } const was = await fsp.lstat(f).then(() => true, (e) => { if (none(e)) return false; throw e; }); if (was) await fsp.rm(f, { recursive: true, force: true }); return was ? 1 : 0; };
  /** those of a folder that `mine(name)` says → how many went */
  const sweep = async (dir, mine) => { let n = 0; for (const x of await list(dir)) if (mine(x)) n += await rm(path.join(dir, x)); return n; };
  const each = async (xs, fn) => { const out = []; for (const x of xs) out.push(await fn(x)); return all(out); };
  /** a name that begins with this window's id and is no other's: `sess-1-2.` and never `sess-1-20.` */
  const ofWindow = (w) => (n) => n.startsWith(`${w}.`) || n.startsWith(`${w}-`);

  const whose = WHERE.create({ dataDir, buffersDir, metaDir, activeSessions, of });
  const keysOf = (act) => act.ids.map((id) => `${act.program}:${id}`);
  /** the paired machines of an act that are in the list still: one that a person took out of it owes nothing */
  const machinesOf = (act) => act.hosts.filter((h) => h && (!of.known || of.known(h)));
  const store = (name) => { const s = of[name] ? of[name]() : null; if (!s) throw Object.assign(new Error(`${name} is not built yet`), { code: 'not_built_yet' }); return s; };

  const places = {
    // …on every machine where it stands: one that does not answer keeps its file, and the others' go all the same. A record that a branch reads stays, here and there
    'program-files': async (act) => {
      const store = WHERE.storeOf(act.program), read = (await whose.family(act.program, act.conv)).forks.length > 0;
      const rs = []; for (const host of ['', ...machinesOf(act)]) { const no = host ? await heldThere(host, act.ids) : read ? 'read_by_forks' : null, r1 = no ? { left: no } : await require('../program-files.js').drop({ store, ids: act.ids, host, dataDir, remote: of.remote }); if (host && r1.left) act.keptOn = [...new Set([...(act.keptOn || []), host])]; rs.push(r1); }
      return all(rs);
    },
    'remote-own': async (act) => {   // what VibeSpace itself left on a paired machine for these windows: its program's output, by the keeper of an ssh machine and by the agent of another one, and the files dropped into it: whole, or those of this one's time (`spansOf`)
      const ws = act.windows.filter((w) => WHERE.WINDOW.test(w)), runs = [...new Set([...ws, ...act.windows.flatMap((w) => act.runs[w] || [])])].filter((x) => /^[\w-]{1,130}$/.test(x)), rs = [];
      const drops = [...ws.filter((w) => !act.holders[w]).map((w) => `${w}:all:`), ...Object.entries(act.holders).filter(([w]) => WHERE.WINDOW.test(w)).flatMap(([w, h]) => whose.spansOf(act.ids, h).map(([from, until]) => `${w}:${from}:${until === null ? '' : until}`))];
      if ((!runs.length && !drops.length) || !of.remote) return { none: true };
      for (const host of machinesOf(act)) {
        const run = await of.remote(host).catch((e) => { if (e && e.code === 'windows_there') return undefined; throw e; }); if (run === undefined) continue; if (!run) { rs.push({ left: 'machine_away' }); continue; }
        for (let i = 0; i < Math.max(runs.length, drops.length); i += WINDOWS_A_CALL) {
          const m = /@@VS-GONE (\d+)/.exec(String(await run(`${RC.decodeArg('g', 1)}; ${RC.decodeArg('s', 2)}; ${LEFT_THERE}`, [runs.slice(i, i + WINDOWS_A_CALL).join(' '), drops.slice(i, i + WINDOWS_A_CALL).join(' ')])));
          rs.push(m ? held(Number(m[1])) : { left: 'no_answer' });
        }
      }
      return all(rs);
    },
    // (its row in a machine's last list stays where its file does: it is all there is to delete it by while that machine is away)
    'remote-copies': async (act) => { const r = await store('hosts').dropConversation(act.ids, { rows: act.own }); return r.went || r.rows ? { went: r.went + (r.rows ? 1 : 0) } : { none: true }; },
    'own-lines': (act) => each(act.ids, async (id) => { const S = require('./own-lines-store.js'), dir = S.dirOf(dataDir, act.program, id), was = (await list(dir)).length; await S.dropConversation(dataDir, act.program, id); return held(was); }).then(async (r) => { const S1 = WHERE.storeOf(act.program) || {}; if (!S1.asideFiles) return r; const { went } = await require('../program-files.js').dropHere(S1.asideFiles, act.ids, dataDir); return all([r, held(went + await S1.asideForget(act.ids, dataDir))]); }),   // (and what was set aside as its account was removed, its title there too: its program has that no more)
    records: async (act) => { const CR = require('./conversation-record.js'), R = of.records && CR.mayHave(act.program) ? of.records() : null; if (!R) return { none: true }; const r = await CR.within(R.drop(act.ids.map((conv) => ({ program: act.program, conv }))), RECORDS_MS) || { no: 'busy' }; return r.no === 'place' ? { none: true } : r.no ? { left: 'held' } : held(r.n); },   // (no such folder here: there is none; another hub has it, its thread is gone, or it makes another one just now: asked again)
    windows: async (act) => {
      if (act.windows.some((w) => activeSessions.has(w))) return { left: 'runs' };   // (one that goes on with another conversation is none of these)
      let n = 0;
      for (const w of act.windows) {
        const mine = ofWindow(w);
        for (const k of WRAPPER_FILE_KINDS) if (k.startsWith('head')) { try { require('./journal-head.js').forgetFile(path.join(buffersDir, `${w}.${k}`)); } catch { /* none kept */ } }
        n += await sweep(buffersDir, (x) => x.startsWith(`${w}.`)) + await sweep(TOMBS, mine) + await sweep(FRAMES, mine) + await sweep(AGENTD, (x) => x === `session-${w}.json`);
      }
      const kept = store('kept'); for (const key of keysOf(act)) if (await kept.forget(key)) n++;
      for (const x of await list(metaDir)) {   // the records of its ends, and one of a window that is no more, whose end left none: it would be a card at the next start
        const f = /^(.+)\.json(\.stopped|\.orphan)?$/.exec(x), o = f && await json(path.join(metaDir, x)); if (!names(o, act.ids) || (o.backend && o.backend !== act.program)) continue;
        const w = o.webuiSessionId || WHERE.windowOfSock(f[1]); if (f[2] || (act.windows.includes(w) && !activeSessions.has(w))) n += await rm(path.join(metaDir, x));
      }
      const heard = require('./heard-marks.js').current(), marks = heard ? await heard.forget(act.windows) : 0; if (marks === null || marks === false) return { left: marks === null ? 'held' : 'not_on_disk' };   // (what its program said of an error, and who began its turn)
      return held(n + marks);
    },
    handed: async (act) => {
      const { fileOf } = require('../handed-records.js'), stems = [...act.ids.map((id) => path.basename(fileOf(buffersDir, id), '.json')), ...act.windows.map((w) => path.basename(fileOf(buffersDir, `hub-${w}`), '.json'))];
      const n = await sweep(HANDED, (x) => stems.some((s) => x === `${s}.json` || x.startsWith(`${s}.json.`) || x === `${s}.img`)) + await sweep(path.join(buffersDir, 'agy-conversation-modes'), (x) => act.ids.some((id) => x === id || x.startsWith(`${id}.`)));
      return held(n);
    },
    rewinds: async (act) => {
      let n = 0;
      for (const id of act.ids) { const key = `${act.program}-${id}`; if (!/^[\w-]{1,130}$/.test(key)) continue; await require('./rewind-kept-door.js').forgetLines(key, { dataRoot: KEPT }); n += await rm(path.join(KEPT, key)); }
      const rs = []; if (of.remote) for (const host of machinesOf(act)) {
        const r = await of.remote(host).catch((e) => { if (e && e.code === 'windows_there') return undefined; throw e; }); if (r === undefined) continue;
        rs.push(r ? held((await require('../program-files.js').dropThere({ home: '.vibespace/agentd/rewind-kept', globs: (id) => [`${act.program}-${id}`] }, act.ids, r)).went) : { left: 'machine_away' });
      }
      const C = of.chains ? of.chains() : null, r = C && typeof C.dropConversation === 'function' ? C.dropConversation(act.ids) : 0;
      return all([r === null ? { left: 'held' } : held(n + (r || 0)), ...rs]);
    },
    // a folder that two conversations had, one behind a /clear of the other, gives up what was dropped in the time of this one
    attachments: async (act) => { let n = 0; for (const w of new Set([...act.windows, ...Object.keys(act.holders)])) n += act.holders[w] ? await whose.takeOut(w, act.ids, act.holders[w]) : await rm(path.join(DROPPED, w)); return held(n); },
    // (the texts of the files that it made are filed under its window's socket: of a window that two had, those last written in this one's time.) An index that this machine cannot have at all is none; a file of one that stands there from before goes whole: it is made anew where it can be
    search: async (act) => {
      const ix = store('search'), its = act.windows.filter((w) => !act.holders[w]);
      const never = ['no-node-sqlite', 'index-under-data', 'not-local-disk'].includes((ix.stats ? ix.stats() : {}).reason); if (never) { let n = 0; if (ix.dir) for (const x of ['search.db', 'search.db-wal', 'search.db-shm']) n += await rm(path.join(ix.dir, x)); return held(n); }
      const spans = Object.entries(act.holders).flatMap(([w, h]) => whose.spansOf(act.ids, h, 0).flatMap(([from, until]) => [w, WHERE.sockOf(w)].filter(Boolean).map((k) => [k, from * 1000, until === null ? null : until * 1000])));
      return held((await ix.forgetConversations([...act.ids, ...its, ...its.map((w) => WHERE.sockOf(w)).filter(Boolean)], { spans })).removed);
    },
    waiting: async (act) => {
      const D = store('deliver'), out = act.ids.map((id) => held(D.dropConversation(id)));
      const G = of.groups ? of.groups() : null; if (G && act.own) for (const id of act.ids) { const r = await G.onConversationEnded(id, { why: 'gone' }); if (r && r.held) out.push({ left: 'groups_held' }); }
      out.push(held(store('handOvers').dropConversation(act.ids)));
      return all(out);
    },
    sent: async (act) => held(store('sentRecord').dropConversation(act.ids)),
    status: async (act) => {
      const S = store('sessionStatus'), T = store('userTodos'), keys = keysOf(act), out = keys.map((k) => held(S.dropConversation(k)));
      try { out.push(held(T.dropConversation([...keys, ...act.ids.map((id) => `claude:${id}`)]))); } catch (e) { if (!e || e.code !== 'todos-unread') throw e; out.push({ left: 'held' }); }
      return all(out);
    },
    lines: async (act) => all([held(store('clearedLines').dropConversation(act.ids)), held(store('writesLost').dropConversation(act.ids))]),
    person: async (act) => {
      const P = store('persistence'), drafts = store('drafts'), out = [held(P.dropConversation(keysOf(act)))];
      if (drafts.held()) out.push({ left: 'held' });
      else { const its = new Set([...act.ids, ...act.windows, ...keysOf(act)]); let n = 0; for (const k of Object.keys(drafts.getAll())) if (its.has(k) || its.has(k.slice(k.indexOf(':') + 1))) { drafts.delete(k, null); n++; } out.push(held(n)); }
      const pics = of.draftPictures ? of.draftPictures() : null; if (pics) for (const w of act.windows) pics.drop(w);
      const st = of.stage ? of.stage() : null; if (st && st.held()) out.push({ left: 'held' }); else if (st) out.push(held(offStage(st, new Set(keysOf(act)))));
      return all(out);
    },
    layouts: async (act) => { const r = await store('persistence').dropGoneWindows(act.ids); return r === null ? { left: 'held' } : r.left ? r : held(r.went); },
    owners: async (act) => {
      const out = [held(store('documents').dropConversation(act.ids)), held(store('designs').dropConversation(act.ids)), act.own ? held(store('conversationIndex').dropConversation(act.ids)) : { none: true }], G = of.grants ? of.grants() : null, g = G && typeof G.forgetNames === 'function' ? G.forgetNames(act.ids) : null; if (g) out.push(g.ok ? held(g.changed) : { left: 'held' });
      const B = of.browsers ? of.browsers() : null;
      if (B && act.own) {   // its own browser, with what it kept: nobody comes back for it. The browser first, then the note of whose it is: one that cannot go now is found again. Where the conversation stays in the list, so does its browser
        const keys = itsBrowsers(act.ids, (id) => B.bindings.lookup(id)); let left = null;
        for (const k of keys) { try { await B.kept.forget(k, 'its conversation was deleted'); out.push({ went: 1 }); } catch (e) { if (!e || e.code !== 'not_kept') left = String((e && e.code) || 'an error'); } }
        out.push(left ? { left } : held((B.bindings.dropConversation(act.ids) || { length: null }).length));
      }
      return all(out);
    },
    teams: async (act) => {   // (what the window of the usage groups by once a Task Group is deleted. In memory it is gone at once; what is not on the disk yet would be back at the next start, so it is owed until it is)
      const T = store('taskGroups'); try { const r = await T.forgetInGoneTeams(act.ids); return r.notOnDisk || !(await T.persisted()) ? { left: 'not_on_disk' } : held(r.ids); } catch (e) { if (!e || e.code !== 'TASK_GROUPS_UNREAD') throw e; return { left: 'held' }; }
    },
    jobs: async (act) => { const r = store('jobs').dropConversation(act.ids); return r === null ? { left: 'held' } : r.left.length ? { left: r.left[0] } : held(r.went); },
  };

  /** WAS THE PERSON TOLD ALREADY that this machine cannot say what runs there? One whose look at its folders never ends in time could else let nothing be deleted, ever: who presses once more goes on, and the file there stays (`heldThere`), with the reason */
  const saidUnread = new Map(), tellMute = (h, conv) => { const k = `${h}\0${conv}`; saidUnread.delete(k); saidUnread.set(k, Date.now()); if (saidUnread.size > 500) saidUnread.delete(saidUnread.keys().next().value); }, unsaid = (h, conv) => { const was = Date.now() - (saidUnread.get(`${h}\0${conv}`) || 0) < UNSAID_MS; if (!was) tellMute(h, conv); return was; };
  /** …so what the dialog says of that machine counts as told: does it answer and yet not say what runs there, asked anew for SAY_MS? (Asked once more at the end, for what has landed meanwhile: each look that was given up goes on by itself.) The press goes on then by the person's choice, at the first time */
  const mute = async (h, who) => { if (!of.rowsThere || (await of.rowsThere(h, who.ids, true, SAY_MS)).known || (await of.rowsThere(h, who.ids, false, SAY_MS)).known) return false; tellMute(h, who.conv); return true; };
  /** the browsers that are its own alone: a window that Claude gave a new conversation, for the one that it was to go on with was held elsewhere, keeps the browser of that one, with its sign-ins */
  const itsBrowsers = (ids, lookup) => [...new Set(ids.map(lookup).filter(Boolean))].filter((k) => !require('./browser-key.js').heldByAnother(activeSessions, k, ids.find((id) => lookup(id) === k)));   // (a terminal between two conversations has none yet, and keeps its browser)
  /** WHY IT CANNOT BE DELETED NOW → null, or a code with what the sentence names. `fresh`: at the press each list is read anew, this machine's and each paired one's; a machine that does not answer said last what its row says */
  async function live(who, { fresh = true, silent = null } = {}) {
    if (deleted.held()) return { code: 'deleted_unread' };
    const ids = who.ids && who.ids.length ? who.ids : [who.conv], hosts = [...new Set([who.host || '', ...(who.hosts || [])])].filter(Boolean), over = (s) => !s || s === 'stopped' || s === 'archived';
    for (const [id, s] of activeSessions) if (s && (s.backend || 'claude') === who.program && (ids.includes(s.backendSessionId) || ids.includes(s.claudeSessionId))) return { code: branchWaits(s) ? 'fork_waits' : 'runs', window: id, name: String(s.name || '').slice(0, 120), host: s.host || '' };
    if (of.starting && ids.some((id) => of.starting(who.program, id))) return { code: 'runs' };   // a start on its way holds it (src/ws-create.js)
    const STANDS = require('../window-standing.js'); for (const id of ids) { const m = STANDS.windowMayRun(activeSessions, id); if (m) return { code: STANDS.refusedBy(m, id, '').maybe ? 'may_run' : 'runs', window: m[0], inWindow: String(m[1].name || '').slice(0, 120), host: m[1].host || '' }; }   // …and a terminal of ours that is on it, may be, or has it open still: it goes by no id, or by another one
    if (fresh && of.listAnew && !(await of.listAnew())) return { code: 'list_unread' };   // whether a program holds it, in a terminal of the person's own, is not known now
    const rows = of.rowsHere ? await of.rowsHere() : []; if (rows === null) return { code: 'list_unread' };
    for (const r of rows) if (r && (r.backend || 'claude') === who.program && ids.includes(r.backendSessionId || r.sessionId)) { if (!over(r.status)) return { code: 'runs', elsewhere: true, host: r.host || '' }; if (r.mayRun || r.liveness === 'unknown') return { code: 'may_run', host: r.host || '' }; }
    for (const h of hosts) { const r = of.rowsThere ? await of.rowsThere(h, ids, fresh, fresh ? 0 : SAY_MS) : { known: true, rows: [] }, on = r.rows.find((x) => !over(x.status)); if (!r.known && silent) silent.add(h); if (on) return { code: r.known ? 'runs' : 'may_run', elsewhere: true, host: h };
      if (r.rows.some((x) => x.mayRun || x.liveness === 'unknown')) return { code: 'may_run', host: h };
      if (fresh && !r.known && of.away && !unsaid(h, who.conv) && !(await of.away(h))) return { code: 'list_unread', host: h };   // it answers, and what runs there it did not say: its last list may be from before somebody opened it in a terminal
    }
    const busy = of.busy ? await of.busy(who, ids) : null; if (busy) return { code: busy };   // a move of it, a repair of its file
    const work = store('jobs').workOf(ids); if (work === null) return { code: 'jobs_unread' };
    if (work.live.length) return { code: 'work_runs', jobs: work.live.slice(0, 5), n: work.live.length };
    return null;
  }
  /** MAY THE FILE ON THAT MACHINE GO NOW → null, or why not: asked in front of each one's going, for a machine that did not answer at the press may answer by now. One that is away says so itself (src/program-files.js) */
  const heldThere = async (host, ids) => { const r = of.rowsThere ? await of.rowsThere(host, ids, false) : { known: true, rows: [] }; return r.rows.some((x) => (x.status && x.status !== 'stopped' && x.status !== 'archived') || x.mayRun || x.liveness === 'unknown') ? 'runs_there' : !r.known && of.away && !(await of.away(host)) ? 'list_unread' : null; };
  const branchWaits = (s) => { try { return require('../claude-lock-capture.js').liveForkPending(s); } catch { return false; } };
  /** ALL THAT IS ITS OWN, for the press → who, with its ids, its machines and its windows */
  async function look(who) { const first = whose.machinesOf([who.conv], who.host), f = await whose.family(who.program, who.conv, first), hosts = whose.machinesOf(f.ids, who.host), w = await whose.windowsOf(f.ids, who.program); return { ...who, ids: f.ids, helpers: f.helpers, forks: f.forks, hosts, windows: w.mine, holders: w.holders, runs: w.runs }; }
  const missing = Object.keys(DP.GOES).filter((k) => !places[k]); if (missing.length) throw new Error(`conversation-delete: ${missing.join(', ')}: nobody`);
  /** a deletion that a stop of the hub cut off, before its files went: did somebody write one since (in a terminal that is closed again)? By the files here, and by what each machine's list says of the time */
  const wentOn = async (act) => {
    const own = (WHERE.storeOf(act.program) || {}).ownFiles; if (own && await require('../program-files.js').writtenSince(own, act.ids, dataDir, act.at)) return true;
    for (const h of machinesOf(act)) for (const r of (of.rowsThere ? (await of.rowsThere(h, act.ids, true)).rows : [])) if (Math.max(Number(r.updatedAt) || 0, Number(r.lastActivity) || 0, Number(r.startedAt) || 0) > act.at + CLOCKS_MS) return true;
    return false;
  };
  const door = DEL.create({ list: deleted, places, live, wentOn, told, log });
  return { ...door, live, wentOn, look, whose, itsBrowsers, mute, places };
}

/** A DELETED CONVERSATION WHOSE PROGRAM's FILE STANDS AGAIN (a backup that a person put back, a copy on another machine) and that is begun (src/ws-create.js): it is no deleted one from then on → did it stand? */
let current = null;
const broughtBack = async (backend, id, host = '', o = {}) => { try { return !!current && !!await current.back(backend, id, host, o); } catch { return false; } };
/** …AND THE ROWS OF A PROGRAM THAT STILL NAMES IT: Antigravity has the titles in an index of its own, which is not ours to write, and its rows are made of that. A deleted one is no row until the file that it is itself (`itself`, of its `ownFiles`) stands again, and not a folder that bears its id: then it is no deleted one any more. That is looked for once a minute at most */
const asked = new Map(), AGAIN_MS = 60000;
function withoutDeleted(backend, rows) {
  const D = require('./deleted-list.js'), id = (r) => r && (r.backendSessionId || r.sessionId); if (!Array.isArray(rows) || !rows.some((r) => D.isGone(id(r), backend))) return rows;
  let h = null; try { h = require('../harnesses').get(backend); } catch { /* its plugin is off */ } if (!h || !h.store || !h.store.ownFiles) return rows;   // (one whose service says what there is)
  return rows.filter((r) => { if (!D.isGone(id(r), backend)) return true; const k = `${backend}:${id(r)}`; if (Date.now() - (asked.get(k) || 0) >= AGAIN_MS) { asked.set(k, Date.now()); broughtBack(backend, id(r), '', { itself: true }); } return false; });
}

/** THE HUB'S OWN: its stores handed in, its two routes. A PERSON ON THIS PAGE ALONE: no agent's token, no job's, no other site (src/routes/account-tails.js personOnlyDoor).
 *    POST /api/conversation-delete/read  { backend, id, host }   what the dialog says before the press (a read, asked by POST as every read that is a person's: row B-fa62)
 *    POST /api/conversation-delete  { backend, id, host, own }   the press → conversation-delete.js remove's answer */
function mount(app, deps) {
  const { dataDir, buffersDir, metaDir, activeSessions, hosts, remoteFs, broadcast = () => { }, endsOver = async () => [], log = (l) => console.warn(l) } = deps;
  const deleted = deps.list || require('./deleted-list.js').installed(), SESS = () => require('../routes/sessions.js');
  const quiet = (fn) => { try { return fn() || null; } catch { return null; } }, by = 'human:owner', nameOf = (h) => quiet(() => hosts.nameOf(h)) || h;
  const away = async (h) => !quiet(() => hosts.get(h)) || quiet(() => hosts.linkState(h)) === 'offline' || !(await hosts.reachable(h)).ok;   // (`reachable` asks no machine that is paired by its agent: its link says it)
  /** who runs a script on that machine (its text, its arguments) → a function, or null: it does not answer */
  const remote = async (host) => {
    if (await away(host)) return null;
    const rfs = remoteFs().as(by); if (await rfs.isWindowsAgent(host)) throw Object.assign(new Error('a Windows machine has no such shell'), { code: 'windows_there' });
    return (script, args) => rfs._run(host, RC.remoteCommand(script, args), { timeoutMs: 60000 });
  };
  const door = wire({ dataDir, buffersDir, metaDir, activeSessions, list: deleted, log,
    told: (what) => broadcast({ type: 'conversation-deleted', backend: what.program, backendSessionId: what.conv, ids: what.ids, windows: what.windows, file: what.file }),
    of: { ...deps.of, hosts: () => hosts, remote, away, known: (h) => { try { return !!hosts.get(h); } catch (e) { if (e && e.code === 'host_not_found') return false; throw e; } }, idChanges: () => require('./id-changes-store.js').installed(), records: () => require('./conversation-record.js').installed(), chains: () => { const C = require('./file-checkpoint-chains.js'); return C.isInstalled() ? C : null; }, search: () => require('./search-index.js').get(), sentRecord: () => require('./sent-record.js'), writesLost: () => require('./writes-lost.js').installed(), clearedLines: () => require('./cleared-line.js').installed(), conversationIndex: () => hosts.convIndex, grants: () => require('./grants-store.js').store(),
      browsers: () => { const k = quiet(() => require('./browser-keeper.js').keeper()), kept = k && typeof k.keptStore === 'function' ? k.keptStore() : null; return kept ? { kept, bindings: require('./browser-bindings.js').create({ dataDir }) } : null; },
      rowsHere: () => SESS().sessionRowsAsked(['backend', 'backendSessionId', 'sessionId', 'status', 'mayRun', 'liveness', 'host']), listAnew: async () => (await SESS().listAnew()) === true || SESS().listAge() <= LIST_OLD_MS, rowsThere: (h, ids, fresh, ms) => hosts.rowsThere(h, ids, { fresh, ...(ms ? { ms } : {}) }),
      starting: (program, id) => require('../ws-create.js').resumeAnywhere(program, id),
      busy: async (who, ids) => { if (ids.some((id) => ((SESS().rescuesNow() || {})[id] || {}).state === 'running')) return 'repairing'; const h = SESS().heldAccountOf(who.program, who.conv, []); return h && h.code === 'conversation-moving' ? 'moving' : null; } } });
  const program = (id) => { const h = quiet(() => require('../harnesses').get(id)); return h && h.store ? h : null; }, idOk = (x) => typeof x === 'string' && x.length > 0 && x.length <= 500;
  const whoOf = async (q) => {
    const backend = String(q.backend || 'claude'), h = program(backend), host = q.host && q.host !== 'local' ? String(q.host) : '';
    if (!h || !idOk(q.id)) return { bad: 'bad_args' };
    if (host && !quiet(() => hosts.get(host))) return { bad: 'no_such_machine' };
    return { h, who: await door.look({ program: backend, conv: String(q.id), host }) };
  };
  const named = (x) => (x && x.host ? { ...x, hostName: nameOf(x.host) } : x);
  const guard = (req, res) => require('../routes/account-tails.js').personOnlyDoor(req, res), codeOf = (e) => String((e && e.code) || 'unreadable');
  app.post('/api/conversation-delete/read', async (req, res) => {
    if (!guard(req, res)) return;
    try {
      const { bad, h, who } = await whoOf(req.body || {}); if (bad) return res.status(400).json({ error: 'which conversation?', code: bad });
      const own = h.store.ownFiles, service = typeof h.store.dropOwn === 'function', work = quiet(() => deps.of.jobs().workOf(who.ids)) || {}, B = quiet(() => require('./browser-bindings.js').create({ dataDir }));
      const unsure = new Set(), no = await door.live(who, { fresh: false, silent: unsure }), machines = await Promise.all(who.hosts.map(async (m) => { const far = await away(m), silent = !far && !no && unsure.has(m) && await door.mute(m, who); return { id: m, name: nameOf(m), away: far, windows: await remoteFs().as(by).isWindowsAgent(m).catch(() => false), ...(silent ? { mute: true } : {}) }; }));
      const files = own ? (await require('../program-files.js').filesHere(own, who.ids, dataDir)).length : 0;
      res.json({ ok: true, program: h.label || who.program, keeps: service ? 'service' : own ? 'files' : 'nothing', files, machines, shared: (own && own.shared) || [], helpers: (who.helpers || 0) + (own ? await require('../program-files.js').helpersHere(own, who.ids, dataDir) : 0) + (h.store.asideFiles ? await require('../program-files.js').helpersHere(h.store.asideFiles, who.ids, dataDir) : 0), dropped: await door.whose.anyDropped(who.windows, who.ids, who.holders) ? true : who.hosts.length && who.windows.length ? 'maybe' : false, forks: who.forks.map((f) => f.name || f.id.slice(0, 8)).slice(0, 200), stopped: (work.stopped || []).map((j) => j.name).slice(0, 200),
        browser: !!B && door.itsBrowsers(who.ids, (id) => quiet(() => B.lookup(id))).length > 0, no: named(no), ...(service ? { off: quiet(() => h.store.offBecause()) || null, never: quiet(() => h.store.dropsNone()) === true } : {}) });
    } catch (e) { log(`[delete] what a deletion would take could not be looked at (${(e && e.code) || 'an error'})`); res.status(503).json({ error: 'VibeSpace could not look at what this conversation left. Nothing was deleted. Try again in a moment.', code: codeOf(e) }); }
  });
  app.post('/api/conversation-delete', async (req, res) => {
    if (!guard(req, res)) return; let asked = false;   // (is anything begun? Not before `remove`, and not where it says so itself: `before`)
    try {
      const { bad, who } = await whoOf(req.body || {}); if (bad) return res.status(400).json({ ok: false, code: bad });
      const over = await endsOver(who.ids, { ms: 20000 }); if (over === null) return res.status(409).json({ ok: false, code: 'ending' });
      const its = over.length ? { ...who, ...await door.look(who) } : who;
      asked = true; const r = await door.remove(its, { own: req.body.own !== false });
      res.status(r.ok ? 200 : 409).json({ ...named(r), ...(r.keptOn ? { keptOn: r.keptOn.map(nameOf) } : {}) });
    } catch (e) { log(`[delete] a deletion could not be done (${(e && e.code) || 'an error'})${!asked || (e && e.before) ? ': nothing of it was begun' : ': what was begun of it is asked again'}`); res.status(e && e.code === 'list_unread' ? 409 : 500).json({ ok: false, code: e && e.code === 'list_unread' ? 'list_unread' : !asked || (e && e.before) ? 'unreadable' : 'broke_off' }); }
  });
  current = { back: async (backend, id, host, { itself = false } = {}) => { const h = program(backend); if (!h) return false; const there = host ? (await hosts.rowsThere(host, [id], { fresh: true })).rows.length > 0 : !!h.store.ownFiles && (await require('../program-files.js').filesHere(itself && h.store.ownFiles.itself ? { ...h.store.ownFiles, globs: h.store.ownFiles.itself } : h.store.ownFiles, id, dataDir)).length > 0; return there && deleted.back(id); } };
  const t = setTimeout(() => { door.again().catch((e) => log(`[delete] what was owed at the last stop could not be asked (${(e && e.code) || 'an error'})`)); }, deps.againAfterMs || 45000); t.unref?.();   // once the records of the runs before are read
  return door;
}
module.exports = { wire, mount, broughtBack, withoutDeleted };
