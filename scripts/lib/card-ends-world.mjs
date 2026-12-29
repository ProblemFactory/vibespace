// scripts/lib/card-ends-world.mjs — THE ONE WORLD of test-card-ends-landing and test-card-ends-restart (lane bl-ci, 主开发 r18795): the first suite's own lines, moved word for word — its fake tools, one hub
// (a real vault engine, the grants store on a disk the suite holds, the doors), how a card is drawn and how it ended, and the scene of a press while the disk has the write. Each suite has its own
// scratch root and its own copies of the product.
import { scratch, anchored } from '../scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './check.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { heldGrants, asked, until } from './held-grants.mjs';
import { itemView } from '../../src/lib/inbox-window-layout.js';

const REPO = path.resolve(new URL('../..', import.meta.url).pathname), require = createRequire(import.meta.url), R = (f) => require(path.join(REPO, f));
const DF = 'src/server/vault-run-door.js', PF = 'src/server/vault-paste-door.js', EF = 'src/server/automation-engine.js', JF = 'src/server/vault-job-door.js', SF = 'src/server/sign-in-notice.js', VE = R('src/server/vault-engine.js'), DOOR = R(DF), PASTE = R(PF), UG = R('src/server/vault-use-grants.js'), BLS = R('src/server/browser-logins.js'), VC = R('src/server/vault-contents.js'), SW = R('src/store-writer.js'), FA = R('src/foryou-actions.js'), VI = R('src/vault-inventory.js'), { UserTodoManager } = R('src/user-todos.js');
const { ok, report } = checker(), HOLD = setInterval(() => { }, 1 << 30);   // (what the doors wait on holds no process open; the suite ends by its report)
const ROOT = scratch('card-ends'); fs.rmSync(ROOT, { recursive: true, force: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
for (const t of ['curl', 'sh']) fs.writeFileSync(path.join(BIN, t), `#!/bin/sh\nprintf '%s ran\\n' '${t}'\n`, { mode: 0o555 });
fs.chmodSync(BIN, 0o555);   // (a program the agent cannot write: «Always» is offered for it)
process.prependListener('exit', () => { try { fs.chmodSync(BIN, 0o755); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('card-ends', REPO), srcOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), copy = (f, tag, ...edits) => M.load(f, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), srcOf(f)), tag);
const H = heldGrants(ROOT), quiet = { log() { }, warn() { }, error() { } }, turn = () => new Promise((n) => setImmediate(n));
const RUNS = 'vault-run.json', PW = 'the second password of this suite', VALUE = ['v', crypto.randomBytes(9).toString('hex')].join('-'), CID = 'cid-asker-1', OTHER = 'cid-other-2', SITE = 'https://shop.example.test', API = 'https://api.tts.example/v1/x', SID = 'secret:0123456789';

/** One hub: `dir` = the folder of one before it (a start after an end), `D` / `P` / `V`: a changed copy of the run door, the paste door, the engine; `more`: what the run door is made with beside */
async function world({ D = DOOR, P = PASTE, V = VE, dir, ...more } = {}) {
  const g = H.world(dir ? { dir } : {}), work = path.join(g.dir, 'work'), runRoot = path.join(g.dir, 'run'), logs = [], told = [], log = (m) => logs.push(String(m));
  for (const d of [work, runRoot]) fs.mkdirSync(d, { recursive: true });
  const vault = V.create({ dataDir: g.data, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false, bcast: () => { } });
  if (!dir) await vault.setup(PW);
  const userTodos = new UserTodoManager({ dataDir: g.data, expirySweepMs: 0 }), useGrants = UG.create({ grants: () => g.g, vault, dataDir: g.data, log });
  const f = path.join(g.data, RUNS), rows = g.lands; g.lands = () => { g.S.failOn(RUNS, false); g.S.unhold(RUNS); rows(); if (g.W.pending(f)) g.W.flushSync([f], { waitedBy: 'a suite of the cards' }); };
  const door = D.create({ dataDir: g.data, writer: g.W, vault, userTodos, sources: { secrets: () => VC.secretSource({ vault }) }, instanceKind: () => 'cluster', runRoot: () => runRoot, home: g.dir, agentEnv: () => ({ ...process.env, PATH: `${BIN}:${process.env.PATH}` }), killGraceMs: 400, pipeGraceMs: 300, liveOf: () => true, log, useGrants, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), isRootOwned: (p) => p === BIN || String(p).startsWith(BIN + '/'), ...more });
  const logins = BLS.create({ vault, grants: () => g.g, log }), paste = P.create({ vault, userTodos, deliver: { stashFor: (cid, e) => { told.push({ cid, ...e }); return { stored: true }; } }, vaultRun: door, logins, useGrants, log });
  if (!dir) { const p = vault.secretPut(SID, VALUE, { prov: 'owner', label: 'TTS API key', kind: 'api-key', hosts: [] }); if (!p.ok) throw new Error(`the harness: ${p.code}`); }
  const id = `secrets:${SID}#secret`, ref = `vault://secrets/${SID}/secret`, caller = (cid = CID) => ({ conversationId: cid, sessionKey: `claude:${cid}`, name: cid, cwd: work, scope: cid });
  const open = (type, cid = CID) => (userTodos.snapshot().open || []).find((i) => i.action && i.action.type === type && i.sessionKey === `claude:${cid}`) || null, item = (i) => userTodos.get(i.id);
  const cards = new Set();   // (one conversation may have several up)
  /** a run asked for: `r` once it ended, its card once it is up; `env`: which entries it uses, by the variable of each */
  const run = async (argv, cid = CID, env = { T: ref }) => { const b = { r: null }, up = () => (userTodos.snapshot().open || []).find((i) => i.action && i.action.type === 'vault-run-ask' && i.sessionKey === `claude:${cid}` && !cards.has(i.id)) || null; b.p = door.run({ caller: caller(cid), args: [...Object.entries(env).flatMap(([k, v]) => ['--env', `${k}=${v}`]), '--', ...argv], cwd: work }).then((r) => { b.r = r; return r; }); await until(() => b.r || up(), 'the run\'s card, or its end'); b.card = b.r ? null : { ...up() }; if (b.card) cards.add(b.card.id); return b; };
  /** what the disk's own file holds of the entry, and whether its switch is on */
  const rowOnDisk = () => (g.row('vault-use', id) || { to: [] }).to.map((m) => m.key).join('+') || '-', isOn = () => (door.rowFacts({ id }).open ? 'on' : 'off');
  return { g, vault, userTodos, useGrants, door, logins, paste, logs, told, id, ref, caller, open, item, run, rowOnDisk, isOn, members: () => (g.g.rowsFor('vault-use', id)[0] || { to: [] }).to.map((m) => m.key).join('+') || '-' };
}
const LV = { t: (s) => s }, ANSWER = /^(hub-|shape-|grant-|secret-)/;
/** a card as it is drawn, in For you and in the Vault window's band: how many answers it offers, and whether it says that it is being saved */
const drawn = (i) => { const n = itemView(i, LV).actions.filter((a) => ANSWER.test(a)).length + (i.action.saving ? VI.bandDoorsOf(i).length : 0); return `${n ? 'answers' : 'no answers'}${FA.savingWords(i, (s) => s) ? ', being saved' : ''}`; };
/** how a card ended, or that it is open; what its record says behind its own words */
const endOf = (w, i) => { const x = w.item(i), tail = FA.recordTail(x, (s) => s); return x.status === 'open' ? `open (${drawn(x)})` : `${x.resolvedBy}${tail ? ` «${tail}»` : ''}`; };
/** the notes of presses whose permission is on its way, in the switches' own file as the disk has it */
const notes = (w) => { const f = path.join(w.g.data, RUNS); w.g.W.flushSync([f]); try { return (JSON.parse(fs.readFileSync(f, 'utf8')).pressing || []).length; } catch { return 0; } };
const said = ({ status, body }) => (body.ok ? `${body.outcome}${body.notKept ? ` without ${body.notKept}` : ''}${body.allowed === undefined ? '' : body.allowed ? ' and allowed' : ' and not allowed'}` : `${status === 200 ? '' : `${status} `}${body.code}`);

/** THE SCENE, one for every door: the disk has the write in its hands as the person presses. `press(w, x)` answers → [what was so while it waited, what came of it] */
const pressed = (form, press, { lands = true, meanwhile = null } = {}) => H.leg(async (mods = {}) => {
  const w = await world(mods), x = await form(w); w.g.lands();
  w.g.hang();
  let a = null; const p = asked(() => press(w, x)).then((r) => { a = r; });
  await w.g.hangs(); if (x.b) await until(() => x.b.r, 'the run to end while the disk is waited for'); await turn();
  const then = `${a ? 'answered' : 'waiting'}, ${endOf(w, x.card)}`, other = meanwhile ? await meanwhile(w, x) : null;
  if (!lands) w.g.S.failOn('grants.json', true);
  const early = !!a, noted = notes(w); w.g.lift(); await Promise.race([p, until(() => a, 'the door to answer once the disk has')]); if (!lands && early) { await w.g.failed(); await turn(); }   // (one that answered before the disk did: what the disk said afterwards is what counts)
  const r = { then, says: said(a), end: endOf(w, x.card), mem: w.members(), on: w.isOn(), ...(other == null ? {} : { other }) };
  w.g.S.failOn('grants.json', false); w.g.lands();
  return { ...r, disk: w.rowOnDisk(), notes: `${noted}, then ${notes(w)}`, w, x };
});
const show = ({ w: _w, x: _x, ...r }) => r, J = (o) => JSON.stringify(show(o));
const cardRun = (argv) => async (w) => { w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const b = await w.run(argv); return { b, card: b.card }; }, answerRun = (answer) => (w, x) => w.door.answer(x.card.action.askId, { answer, reauthed: true, person: true });
const CURL = ['curl', API], SHELL = ['sh', '-c', 'true'];
const STAND = "if (!so.landed) return end();", standingFor = (cid, host = 'api.tts.example') => async (w) => { const q = await w.door.request({ caller: w.caller(cid), entry: w.ref, purpose: `to call ${host}`, standing: true, hosts: [host], cwd: w.caller().cwd }); if (!q.ok) throw new Error(`the harness: ${q.code}`); return { card: { ...w.open('vault-grant-ask', cid) } }; }, standing = standingFor(CID);
/** the conversation has a permission for one address already, with no end, given by hand while the entry is off */
const holds = (w) => { const r = w.useGrants.addMember(w.id, { kind: 'conversation', key: CID, name: CID }, { hosts: ['api.tts.example'], until: null, source: 'request' }, { by: 'user' }); if (!r.ok) throw new Error(`the harness: ${r.code}`); w.g.lands(); };
const answerStanding = (w, x) => w.door.answerRequest(x.card.action.askId, { answer: 'standing', reauthed: true, person: true });

export { REPO, DF, PF, EF, JF, SF, SW, ok, report, HOLD, srcOf, copy, H, turn, RUNS, PW, VALUE, CID, OTHER, SITE, world, endOf, notes, said, pressed, show, cardRun, answerRun, CURL, SHELL, STAND, standingFor, standing, holds, answerStanding };
