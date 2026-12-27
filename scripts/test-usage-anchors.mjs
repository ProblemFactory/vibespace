// Dead-reckoning data foundation: identity key precedence (survives sub
// remove+re-add), anchor dedup by fetchedAt, cost-delta pairing. B-574d: a record's line is queued for the store writer (its legs run on a
// placed writer, each with its red on a cut copy).
import { landedFile, placedWriter, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { UsageAnchors, identityKeyFor, costBetween } = require('../src/usage-anchors.js');
let pass=0,fail=0; const ck=(n,c)=>{ if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);if(c){pass++;console.log('  ✓ '+n)}else{fail++;console.log('  ✗ '+n)}};

ck('identity: orgUuid wins', identityKeyFor({accountId:'sub-1', cache:{orgUuid:'ABC'}, email:'x@y.z'})==='org:abc');
ck('identity: email fallback (lowercased)', identityKeyFor({accountId:'sub-1', cache:{}, email:'Me@Ex.COM'})==='email:me@ex.com');
ck('identity: cache orgEmail counts', identityKeyFor({accountId:'sub-1', cache:{orgEmail:'a@b.c'}})==='email:a@b.c');
ck('identity: id last resort', identityKeyFor({accountId:'sub-1', cache:{}})==='acct:sub-1');
ck('identity: SAME key across remove+re-add (new id, same email)',
  identityKeyFor({accountId:'sub-OLD', cache:{}, email:'me@ex.com'})===identityKeyFor({accountId:'sub-NEW', cache:{}, email:'me@ex.com'}));

const dir = fs.mkdtempSync(path.join(os.tmpdir(),'vsanchor-'));
const ua = new UsageAnchors({ dataDir: dir });
const cache1 = { fetchedAt: 1000, source:'statusline', fiveHour:{utilization:0.2,resetsAt:99}, sevenDay:{utilization:0.5,resetsAt:999}, scopedWeekly:[{name:'Fable',utilization:0.3,resetsAt:999}] };
ck('first anchor recorded', ua.maybeRecord({identityKey:'email:a@b.c', accountId:'sub-1', cache:cache1})===true);
ck('same fetchedAt deduped', ua.maybeRecord({identityKey:'email:a@b.c', accountId:'sub-1', cache:cache1})===false);
const cache2 = { ...cache1, fetchedAt: 2000, sevenDay:{utilization:0.55,resetsAt:999} };
ck('newer anchor recorded with prev linkage', ua.maybeRecord({identityKey:'email:a@b.c', accountId:'sub-1', cache:cache2, costSince:{total:1.5,byFamily:{fable:1.5},requests:3}})===true);
const last = ua.lastAnchor('email:a@b.c');
ck('lastAnchor = newest, carries prevFetchedAt + costSince', last.fetchedAt===2000 && last.prevFetchedAt===1000 && last.costSince.total===1.5);
ck('buckets serialized (Fable kept)', last.buckets.scopedWeekly[0].name==='Fable');
// costBetween over a fake ledger
// host event WITH a resolved acct COUNTS since 2.297.0 (quota is per-account
// GLOBAL — another machine's spend is still this account's spend); only the
// unresolved host-bucket (atype:'host') stays out of the odometer.
const fakeUH = { _events: function*(){ yield {acct:'sub-1',ts:1500,model:'claude-fable-5',host:null}; yield {acct:'sub-1',ts:1600,model:'claude-opus-4-8',host:null}; yield {acct:'other',ts:1500,model:'claude-fable-5',host:null}; yield {acct:'sub-1',ts:1500,model:'x',host:'h1'}; yield {acct:'host-h1',atype:'host',ts:1500,model:'x',host:'h1'}; }, _cost: ()=>2 };
const cb = costBetween(fakeUH, 'sub-1', 1000, 2000);
ck('costBetween: filters account, counts RESOLVED remote spend, excludes the host bucket', cb.total===6 && cb.byFamily.fable===2 && cb.byFamily.opus===2 && cb.byFamily.other===2 && cb.requests===3);
// fabricated placeholder buckets (status 'unknown', the statusline hook's
// defensive fallback) must never anchor — a u:0 fabrication paired with the
// next real reading forged a du=+full pair (~6× rate inflation, verifier repro)
const cache3 = { fetchedAt: 3000, source:'statusline', fiveHour:{utilization:0,status:'unknown',resetsAt:0}, sevenDay:{utilization:0.6,resetsAt:999}, scopedWeekly:[] };
ua.maybeRecord({identityKey:'email:a@b.c', accountId:'sub-1', cache:cache3});
ck('status-unknown bucket records as null (never anchors a fabrication)', ua.lastAnchor('email:a@b.c').buckets.fiveHour===null && ua.lastAnchor('email:a@b.c').buckets.sevenDay.u===0.6);
// THE LINE IS QUEUED (B-574d, 主开发 r15071 / r15081): a record is the file's last one at once, its line lands by the store writer
{
  const rows = fs.readFileSync(landedFile(ua._file('email:a@b.c')), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ck('queued: the three records are on disk once written, each once, in order', rows.map((r) => r.fetchedAt).join() === '1000,2000,3000');
}
const A_REL = 'src/usage-anchors.js', A_SRC = fs.readFileSync(path.join(REPO, A_REL), 'utf8'), MUT = mutantCopies('usage-anchors', REPO);
const copy = (from, to, tag) => MUT.load(A_REL, anchored(A_SRC, from, to, tag), tag);
const at = (ms) => ({ fetchedAt: ms, source: 'statusline', sevenDay: { utilization: 0.5, resetsAt: 999 } });
const home = (tag) => { const d = path.join(dir, tag); fs.mkdirSync(path.join(d, 'usage-anchors'), { recursive: true }); return d; };
const linesOf = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
{ // …and every reader of the last record knows it: a store whose last lines are not read yet, and one that reads them again (after a rewrite)
  const KEY = 'acct:sub-q', known = (Mod, tag) => placedWriter(async (P) => {
    const dataDir = home(tag), A = new Mod.UsageAnchors({ dataDir }), f = A._file(KEY);
    A.maybeRecord({ identityKey: KEY, accountId: 'sub-q', cache: at(1000) }); P.step(f);
    A.maybeRecord({ identityKey: KEY, accountId: 'sub-q', cache: at(2000) });   // its line is on its way
    const unread = (new Mod.UsageAnchors({ dataDir }).lastAnchor(KEY) || {}).fetchedAt;
    Mod.noteAnchorsRewritten(A.dir); await A.prime();
    return { disk: linesOf(f), unread, read: (A.lastAnchor(KEY) || {}).fetchedAt, ready: A.ready() };
  });
  const g = await known(require('../' + A_REL), 'known');
  ck(`queued: with one of two lines on disk the last record is the queued one, before the folder is read (${g.unread}) and after it is read again (${g.read})`, g.disk === 1 && g.unread === 2000 && g.read === 2000 && g.ready === true);
  const p = await known(copy('    for (const name of this._queues.keys()) { const last = this._queuedLast(name); if (last) this._since.set(name, last); }', '', 'prime-knows-no-queue'), 'known-r1');
  const l = await known(copy('    const queued = this._queuedLast(this._name(key)); if (queued) return queued;', '', 'last-knows-no-queue'), 'known-r2');
  ck(`RED (each reader's line cut): the older record is taken for the last — after the read ${p.read}, before it ${l.unread}`, p.read === 1000 && l.unread === 1000);
}
{ // NEVER TWICE, for a line twice is a pair counted twice: a write not answered whose bytes landed — looked up in the file's end; at a stop
  // where that end cannot be read the line is left out. Its journal words never hold the address an email kind's file name holds
  const KEY = 'email:someone@example.test', reads = (fl) => fl === undefined || fl === 'r' || (typeof fl === 'number' && (fl & 3) === fs.constants.O_RDONLY),   // an open for reading, by a word or by numbers
    doubt = (Mod, tag, stop) => placedWriter(async (P) => {
    const A = new Mod.UsageAnchors({ dataDir: home(tag) }), f = A._file(KEY), said = [], ww = console.warn, open = fs.openSync;
    console.warn = (...a) => said.push(a.join(' '));
    try {
      A.maybeRecord({ identityKey: KEY, accountId: 'sub-z', cache: at(1000) });
      const n0 = P.asks; P.step(f, { answer: false });   // every byte lands, a failure is heard
      if (stop) { fs.openSync = function (p, flag, ...a) { if (p === f && reads(flag)) throw Object.assign(new Error('EIO (placed)'), { code: 'EIO' }); return open.call(this, p, flag, ...a); }; P.step(f, { sync: true }); }
      else { for (let i = 0; i < 400 && P.asks === n0; i++) await new Promise((z) => setTimeout(z, 5)); P.step(f); }
      return { lines: linesOf(f), owed: A._queue(A._name(KEY)).pending().length, lost: A._queue(A._name(KEY)).lost().total, said };
    } finally { console.warn = ww; fs.openSync = open; }
  });
  const Real = require('../' + A_REL), g = await doubt(Real, 'twice', false), s = await doubt(Real, 'twice-stop', true);
  ck('queued: a write that landed and was not answered is found in the file\'s end — one line, none owed', g.lines === 1 && g.owed === 0 && g.lost === 0);
  ck('queued: at a stop whose look at the end is refused the line is LEFT OUT and counted (it may stand there: one line)', s.lines === 1 && s.owed === 0 && s.lost === 1);
  const r = await doubt(copy("atStop: 'leave' }", "atStop: 'again' }", 'stop-writes-again'), 'twice-red', true);
  ck(`RED (written again at that stop): the record stands ${r.lines} times`, r.lines === 2);
  const words = [...g.said, ...s.said], named = await doubt(copy("word: `usage-anchors/${require('./account-pool-auto.js').journalWordOf(name)}`, ", '', 'path-said'), 'word-red', false);
  ck('its journal lines call the file by the account\'s journal word, never its name', words.length >= 2 && words.every((l) => l.includes('usage-anchors/email:…') && !l.includes('@') && !l.includes('someone')));
  ck('RED (its path said): the address is in the journal', named.said.some((l) => l.includes('someone@example.test')));
}
{ // A RETIRE TELLS THE ONE FILE IT MOVED (r15162 (d)): another file's queue keeps what it knows of its end; a rewriter of the folder tells all
  const told = (Mod, tag, one) => { const A = new Mod.UsageAnchors({ dataDir: home(tag) }), qs = ['acct:sub-a', 'acct:sub-b'].map((k) => A._queue(A._name(k))); Mod.noteAnchorsRewritten(A.dir, one ? A._file('acct:sub-a') : null); return qs.map((q) => q.rewrites()).join(); };
  const Real = require('../' + A_REL), one = told(Real, 'told-one', true), all = told(Real, 'told-all', false), red = told(copy("rewrote(String(file || dir || ''));", "rewrote(String(dir || ''));", 'tells-the-folder'), 'told-red', true);
  ck(`a file moved away is told to its own queue alone (${one}), a folder rewritten to each (${all}); RED (the folder told at every retire): ${red}`, one === '1,0' && all === '1,1' && red === '1,1');
}
fs.rmSync(dir,{recursive:true,force:true});
console.log(fail?`${fail} FAILED`:`ALL PASS (${pass})`);
process.exit(fail?1:0);
