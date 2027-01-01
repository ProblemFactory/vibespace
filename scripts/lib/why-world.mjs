// The question «where does this right come from» over a whole made-up team: the real doors, stores, verbs and book of decisions of scripts/team-doors-world.mjs, whoever acts said as a hub says it, and src/server/why.js over them as it is wired. For test-trail-truth
// (each scene in a process of its own). `askA`: an agent asks, of itself or of another · `askP`: the person's page. Who did an act is the real author (src/server/who-acts.js), and its time is the real clock's: a scene holds `at()` beside the act and compares
import path from 'node:path';
process.env.VIBESPACE_TEST_DOORS_ON_DISK = '1'; process.env.VIBESPACE_TEST_DOORS_ONE_BOOK = '1';
export const W = await import('../team-doors-world.mjs');
const { linesIn } = await import('./trail-lines.mjs');
export const { REPO, src, finish, GM, key, WHO: CID, live, real, grants, tasks, store, teamsNow, T, statusKey, groupsOf, lineageOf, exit, windows, keeper, logins, FEED, OPS, channels, automation, SECRET, sealed, cid } = W;
export const TR = src('trail.js'), { K } = TR, WHO = src('server/who-acts.js'), GS = src('server/grants-store.js'), TRAIL = src('server/trail.js'), N = src('server/mode-notes.js'), TEAM = src('team-record.js'), TG = src('trail-groups.js');
GS.install(real); const quietly = { log() { } }, belt = (t, max) => src('peer-text.js').toAgentText(t, { kind: 'line', max });
for (const [id, s] of live) { s.agentToken = ['vsst', `made-up-${id}`].join('_'); s._permissionMode = 'default'; }
WHO.wire({ sessions: () => live, idOf: (s) => s.claudeSessionId || null, signIn: () => false });
export const C = (w) => ({ kind: 'conversation', key: CID[w] }), names = Object.fromEntries(Object.keys(CID).map((w) => [w, `Conversation ${w}`])), PERSON = WHO.ofFrontend({ id: 'desk', name: 'My desk' }), PERSON2 = WHO.ofFrontend({ id: 'phone', name: 'My phone' });
/** `fn` as the act of the person (on one of two devices) or of one of the team, whose session token says who it is */
export const as = (p, fn, how = {}) => WHO.as(p, () => TRAIL.saying(how, fn), 'a suite'), me = (fn, how) => as(PERSON, fn, how), by = (w, fn, how) => as(WHO.ofReq({ headers: { authorization: `Bearer ${live.get(`w-${w}`).agentToken}` } }), fn, how);
export const caller = (w) => { const id = `w-${w}`, s = live.get(id); if (!s) return null; let g = []; try { g = groupsOf(s, id); } catch { /* not read */ } return { sessionKey: statusKey(s, id), conversationId: s.claudeSessionId, scope: id, groups: [...g], inherited: g.length ? lineageOf(g) : [] }; };
export const stopped = new Map(), lastModes = new Map();
const mayUse = src('server/may-use.js').create({ activeSessions: live, sessionKeyOf: statusKey, addressableId: (s) => s.claudeSessionId || null, grants: () => grants, ...quietly, lineageOf, storedRow: async (k) => stopped.get(k) || null, groupsOf: (a) => { const ids = tasks.groupIdsForGrant(a); return Object.assign([...tasks.groupsForSession(a)], { ids: [...ids] }); },
  doors: { channels: () => channels, browser: () => keeper, logins, vaultUse: () => sealed, automation, exits: () => exit, windows: () => windows } });
const shares = { grants: () => grants, teams: teamsNow, answers: (f) => mayUse.answersOf(f), groupName: (id) => tasks.lineageNameOf(id) || '', doors: { channels: () => channels, vault: () => sealed, connections: () => ({ get: (id) => ({ id, label: 'Gate' }) }), keyOfGrant: (id, how) => automation.keyOfGrant(id, how) }, vault: () => ({ blocked() { } }) };
export const actsOver = (mod = src('server/team-acts.js')) => mod.create({ tasks: () => store, sessions: () => live, keyOf: (s) => key(s.claudeSessionId), kept: async (k) => (lastModes.has(k) ? { kept: true, mode: lastModes.get(k) === false ? 'terminal' : 'chat', permission: lastModes.get(k) || null } : null), shares, belt, ...quietly }), acts = actsOver();
export const whyOver = (mod = src('server/why.js')) => mod.create({ book: () => real.trail, factsOf: (k, o) => mayUse.factsOf(k, o), lets: (w, f) => acts.lets(w, f), mayAsk: (a, c) => acts.mayAsk(a, c), tasks: () => store, sessions: () => live, keyOf: (s) => (s.claudeSessionId ? key(s.claudeSessionId) : ''), lastMode: async (k) => lastModes.get(k) ?? null, nameOf: () => null, belt,
  when: (ms) => `<${ms}>`, day: (ms) => new Date(ms).toISOString().slice(0, 10), steps: () => false });
const why0 = whyOver();
/** an answer → { ok, holds, title, code, error, says: its lines as they are read, without what is written at their end, steps: [{ say, at, depth, … }] } */
const plain = (r) => ({ ...r, steps: (r.roads || []).flat(), says: (r.roads || []).flat().map((s) => s.say) });
export const askA = async (w, thing, of, why = why0) => plain(await why.whyAgent({ thing, ...(of ? { of } : {}) }, caller(w))), askP = async (w, thing, why = why0) => plain(await why.whyPerson({ key: key(CID[w]), webuiId: live.has(`w-${w}`) ? `w-${w}` : '', thing }));
export const settle = async () => { await tasks.persisted(); real.landNow(); }, lines = () => linesIn(real, { settle: false }), nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const EXIT = 'exit:host-1:run', R = 'host-1:run';
/** the person's Save of who may use a thing: whoever is not in it is out */
export const set = (d, r, row) => { const was = real.rowsFor(d, r)[0], x = real.set(d, r, { except: [], ...row, removePlaces: true, removeExcept: (was ? was.except : []).map(GM.principalKey) }, 'user'); if (!x.ok) throw new Error(`NOT FORMED: ${d} ${r}: ${x.code} ${x.error}`); };
/** one of the team does something to another by its real verb: give, take */
export const may = async (w, verb, to, what, more = {}) => { const r = await by(w, () => acts[verb]({ member: names[to] || to, what, ...more }, caller(w))); await settle(); return r; };
/** ITS CONVERSATION HAS ANOTHER ID from here on, as the hub hears it: the one line in the book, and the stores go along */
export function renamed(w, now) { const was = CID[w], s = live.get(`w-${w}`); real.trail.renamed(was, now); s.claudeSessionId = s.backendSessionId = now; real.moveConversation(was, now, { by: 'id-change' }); tasks.rekeyConversation(key(was), key(now)).tell?.(); CID[w] = now; return was; }
/** ITS CHAT WAS CLEARED: the next conversation of that window goes on with its place in the team, what was shared there, and its mode */
export function cleared(w, now) { const was = CID[w], s = live.get(`w-${w}`); s.claudeSessionId = s.backendSessionId = now; s._letGoThreads = [was]; tasks.placeMovesOn(key(was), key(now)); real.moveShares(T, was, now); N.goesOn(s, `w-${w}`, () => 'own'); CID[w] = now; return was; }
/** it runs no more / …and again, in the mode `m` */
export function stops(w, ranIn) { const id = `w-${w}`, s = live.get(id); live.delete(id); stopped.set(key(CID[w]), { backend: 'claude', backendSessionId: CID[w], cwd: s.cwd }); lastModes.set(key(CID[w]), ranIn); return (m) => { s._permissionMode = m; live.set(id, s); stopped.delete(key(CID[w])); return s; }; }
/** THE NEXT START OF THE HUB, over a copy of the folders as they are on disk → how many things each of the two stores finds otherwise than the book has them, and the lines it writes for them */
export async function nextStart(name) {
  await settle(); await real.trail.whenWritten(); const fs = await import('node:fs'), dir = W.sub(name); fs.cpSync(real.dataDir, dir, { recursive: true }); fs.copyFileSync(path.join(path.dirname(tasks._file), 'task-groups.json'), path.join(dir, 'task-groups.json'));
  const g = GS.create({ dataDir: dir, ...quietly }), t = new (src('task-groups.js').TaskGroupManager)({ dataDir: dir, homeDir: dir, grants: g, trail: g.trail }), b = [await g.trailBegins(), await t.trailBegins()]; await g.trail.whenWritten();
  return { found: b.map((x) => (x.ok ? x.found : x.code)), lines: linesIn(g, { settle: false }).filter((l) => l.found && l.act !== 'renamed').slice(0, 4) };
}
await settle(); { const b = [await real.trailBegins(), await tasks.trailBegins()]; if (!b.every((x) => x.ok)) throw new Error(`NOT FORMED: the beginnings: ${JSON.stringify(b)}`); }
me(() => store.setTeamLead(T, null)); me(() => store.setTeamLead(T, key(CID.lead)));   // (this world was laid by nobody: from here on the person made that one the lead)
