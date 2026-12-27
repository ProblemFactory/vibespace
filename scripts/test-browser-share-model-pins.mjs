#!/usr/bin/env node
// THE BROWSER SHARE MODEL — SOURCE PINS (fast, text only — lane lg-text-legs-2, B-94d3 part two). MOVED VERBATIM from the heavy
// scripts/test-browser-share-model.mjs (its real keeper + routes, the late key, the lock verdict and every patched-copy CONTROL stay there):
// the WIRING PINs of the fork pin, the late key's ONE mint / ONE writer and the list (src/ws-create.js, src/routes/browser.js,
// src/routes/browser-trace.js, src/server/mounts-plugins-wiring.js, src/server/session-stdout.js, src/server/browser-keeper.js,
// src/browser-profiles.js, server.js), U4's schema pin (src/lib/settings-schema.js) and the src/ censuses (no pin authorizes, no native
// <select> in the panel, the note-line rule over src/lib) with their text-only controls (the 2.369.194 row read through git show), ④g T1 (b)
// the ladder's order in the keeper's source, ④g THE CENSUS OF SAID THINGS, and ④k r9 (⑤) the lineage ledger's one product reader (git grep).
// ②c (主开发 r15104 (c) / r15142) runs three small functions beside its pins: which live session holds a key against its conversation
// (browser-key.js heldByAnother), the key a run was given beside a held one (besideOf / noteBeside; each with its red on a cut copy) and
// a record whose key was decided for no conversation (browser-bindings.js KEY_FOR_NONE).
// Each file is read BY NAME (a census walks src/ and src/lib), so ci.mjs's affected rule selects this suite on a change of any of them.
// Run: node scripts/test-browser-share-model-pins.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(): the leg name is not a string — a swapped call (scripts/lib/check.mjs)'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };

console.log('②a the fork\'s pin (wiring pin)');
{
    const wsc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
    const COPY = /\(data\.fork \|\| priorHolder \|\| left\) && forkParentKey && forkParentKey !== bk\.key(?: && !pin\.held)?\) \{[\s\S]{0,900}copyPin\(forkParentKey, bk\.key\)/;
    ok(COPY.test(wsc), 'WIRING PIN: ws-create copies the parent\'s pin onto a fork\'s new key on the fork branch — and the conversation\'s own onto a key minted beside one in another live session\'s use (主开发 r15104 (c))');
}

console.log('②c a key in another live session\'s use (主开发 r15104 (c)): the three small rules run, the create\'s wiring read — the real server\'s leg: heavy test-browser-continuity ③b');
{
    const BK = require('../src/server/browser-key.js'), BB = require('../src/server/browser-bindings.js');
    const MUT = mutantCopies('share-pins', REPO), K = 'bk-0000c0a1', X = 'conv-x', held = (o, k = K) => BK.heldByAnother(o && new Map(Object.entries(o)), k, X);
    const rows = [
      ['a session that runs another conversation on it', { s1: { _browserKey: 'bk-0000c0a2', claudeSessionId: 'conv-z' }, s2: { _browserKey: K, claudeSessionId: 'conv-y' } }, 's2'],
      ['a terminal whose program ended and whose new one has said nothing yet', { s1: { _browserKey: K, backend: 'codex', claudeSessionId: null, backendSessionId: null } }, 's1'],
      ['the conversation\'s own session, being restarted (claude)', { s1: { _browserKey: K, claudeSessionId: X } }, null],
      ['the same (another harness)', { s1: { _browserKey: K, backend: 'codex', backendSessionId: X } }, null],
      ['sessions with another key, with none, an empty slot', { s1: { _browserKey: 'bk-0000c0a2', claudeSessionId: 'conv-y' }, s2: { claudeSessionId: 'conv-y' }, s3: null }, null],
      ['a session that only OWES it (its start\'s disk did not answer) and runs another conversation: nobody browses with it', { s1: { _browserKey: null, _browserKeyOwed: K, claudeSessionId: 'conv-y' } }, null],
      ['no session, no list', null, null],
    ];
    const bad = rows.filter(([, o, want]) => held(o) !== want).map(([what, o]) => [what, held(o)]);
    ok(!bad.length && held(rows[0][1], '') === null, `heldByAnother: ${rows.length} rows — only a live session that runs another conversation, or none yet, holds the key against its owner; no key is held by nobody`, bad);
    const NO_HOLDER = '  for (const [id, s] of activeSessions) if (s && s._browserKey === key && conversationIdOfSession(s, null) !== String(conversationId || \'\')) return String(id);\n';
    const keySrc = fs.readFileSync(path.join(REPO, 'src/server/browser-key.js'), 'utf8'), BKx = MUT.load('src/server/browser-key.js', anchored(keySrc, NO_HOLDER, '', 'nobody-holds'), 'nobody-holds');
    ok(rows.slice(0, 2).every(([, o]) => BKx.heldByAnother(new Map(Object.entries(o)), K, X) === null), 'RED (the held rule cut): nobody holds the key — the resume takes it back beside the session that uses it, two conversations on one browser');
    // THE KEY KEPT BESIDE (r15142 (2)): the run that got a key of its own is restarted while the other session still holds the conversation's
    const life = (B) => {
      const hub = new Map([['s2', { _browserKey: K, claudeSessionId: 'conv-y' }]]), out = [], ask = () => { const h = B.heldByAnother(hub, K, X), k = B.besideOf(hub, X, h); out.push(h ? k || 'mint' : 'own'); return h; };
      ask(); B.noteBeside(X, 'bk-0000c0b1');   // its first resume mints one beside
      ask(); ask();                             // restarted, twice: the same one
      hub.set('s3', { _browserKey: 'bk-0000c0b1', claudeSessionId: 'conv-w' }); ask(); hub.delete('s3');   // …unless a session of another conversation uses it
      out.push(B.besideOf(hub, 'conv-v', 's2') || 'mint');   // another conversation is not handed it
      hub.delete('s2'); ask();                  // the holder ended: its own key back, the one beside forgotten
      hub.set('s2', { _browserKey: K, claudeSessionId: 'conv-y' }); ask();
      return out.join(' ');
    };
    const LIFE = 'mint bk-0000c0b1 bk-0000c0b1 mint mint own mint', kept = life(BK), third = life(MUT.load('src/server/browser-key.js', anchored(keySrc, 'BESIDE.set(conversationId, key);', '', 'not-kept'), 'not-kept'));
    ok(kept === LIFE && third === 'mint mint mint mint mint own mint', `a run restarted while its conversation's own key is still in use comes back to the key it was given beside it, until the holder has ended (${kept}); RED (the key not kept): a third browser at every restart (${third})`, { kept, third });
    const said = [], store = BB.create({ dataDir: scratchDir('share-pins-bindings'), log: { warn: (l) => said.push(String(l)) } }), meta = { browserKey: 'bk-0000c0a3', claudeSessionId: X, browserKeyFor: BB.KEY_FOR_NONE };
    ok(BB.bindableIdOf(meta) === '' && BB.bindableIdOf({ ...meta, browserKeyFor: X }) === X && store.noteUnbound(meta, 'cw-1') === false && !said.length && store.noteUnbound({ ...meta, browserKeyFor: 'conv-w' }, 'cw-1') === true && said.length === 1,
      'a record whose key was decided for no conversation binds nothing and is not called an implicit fork; one decided for its conversation binds it, one decided for another is said, as before', said);
    const wsc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
    const want = [/priorHolder = prior \? browserKeyMod\.heldByAnother\(activeSessions, prior, resumeAsk\) : null;\n\s*spawnKeyBeside = !!priorHolder;\n\s*beside = browserKeyMod\.besideOf\(activeSessions, resumeAsk, priorHolder\);/,
      /prior: beside \|\| prior, resume: !!\(data\.resume && data\.resumeId\), fork: !!data\.fork \|\| \(!!priorHolder && !beside\),\n\s*mint: browserKeyMod\.mintKey,/,
      /forkParentKey = priorHolder \? \(beside \|\| prior\) : /, /if \(priorHolder\) \{\n\s*browserKeyMod\.noteBeside\(resumeAsk, bk\.key\);/, /\(spawnKeyBeside \? require\('\.\/server\/browser-bindings\.js'\)\.KEY_FOR_NONE : session\._browserWent && session\._browserWent\[0\]\.waits \? session\._browserWent\[0\]\.from : String\(data\.resumeId\)\)/,
      /\} else if \(!be\.variant && pin\.profileId && \(data\.fork \|\| priorHolder \|\| left\) && forkParentKey\) \{/];   // r15142 (4): the witness of a start with no key copies the same pin
    ok(want.every((re) => re.test(wsc)), 'WIRING PIN: ws-create asks it of the resume\'s own key, mints beside a held one through THE mint — once: a restart gets that key back — copies the pin from it (a start with no key: its witness) and writes the key as decided for no conversation', want.map((re) => re.test(wsc)));
}

console.log('② U4 the schema\'s browser.maxRunning (source pin)');
{
    const ss = fs.readFileSync(path.join(REPO, 'src/lib/settings-schema.js'), 'utf8');
    ok(/'browser\.maxRunning': \{\s*type: 'number', default: 6, min: 1, max: 32,/.test(ss) && /category: t\('Agent browser'\), liveApply: true,\s*\},\s*'browser\.defaultPerConversationCap'/.test(ss) && /refused by name/.test(ss), 'U4: the schema declares browser.maxRunning (number, default 6, 1–32, Agent browser) and its words say what happens at the ceiling');
}

console.log('③b the binding\'s choke point (wiring pin)');
{
  ok(/const key = require\('\.\/browser-bindings\.js'\)\.keyOfRecord\(meta\); if \(key\) \{[^\n]*const sid = b\.bindableIdOf\(meta\); if \(sid\) b\.record\(sid, key\); else b\.noteUnbound\(meta, sockName\);/.test(fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8')),
    '③b WIRING PIN: the choke point this leg mirrors is session-stdout.writeSessionMeta\'s own binding line, unchanged');
}

console.log('③e ONE mint, ONE writer (wiring pins)');
{
  // (e) WIRING: ONE mint, ONE writer of the key's session fields (spawn + first use); every route asks the engine;
  //     the server hands it the record reader + THE integration switch; the payload publishes the keyless fact
  const wsc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const rts = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
  const wir = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const svr = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(/mint: browserKeyMod\.mintKey,/.test(wsc) && /browserKeyMod\.applyKey\(session, \{ key: bk\.key, env: be, pin \}\);/.test(wsc) && !/mintBrowserKey\(/.test(wsc) && !/session\._browserKey = /.test(wsc),
    '③e WIRING PIN: ws-create\'s spawn mints through THE mint and writes the key\'s fields through THE writer (browser-key.js) — the late key calls the same two');
  ok(/r = typeof ctx\?\.ensureBrowserKey === 'function' \? await ctx\.ensureBrowserKey\(f\.session, \{ sessionId: f\.sessionId \}\)/.test(rts) && !/— it cannot hold a profile'/.test(rts) && (rts.match(/needKey\(res, /g) || []).length >= 12,
    '③e WIRING PIN: needKey (every cookie route + agentFacts) asks ensureBrowserKey for a keyless session; the old dead-end sentence is gone');
  ok(/ensureBrowserKey: \(session, o\) => browserKeys\.ensureBrowserKey\(session, o\),/.test(wir) && /browserKeys = require\('\.\/browser-key'\)\.create\(\{/.test(wir) && /persistMeta: \(session, patch\) => \{ if \(persistSessionMeta && session\) persistSessionMeta\(session, patch\); \},/.test(wir)
    && /readSessionMetaOf: \(session\) => \(session\?\.sockName \? readSessionMeta\(session\.sockName\) : null\), integrationEnabled: \(\) => integrationEnabled\(\),/.test(svr),
    '③e WIRING PIN: the wiring builds the engine over the routes\' browser-env memo + the keeper, persists through persistSessionMeta (writeSessionMeta — THE choke point), and server.js hands it the record reader + THE integration switch');
}

console.log('— the list\'s wiring pins and the src/ censuses (pins, <select>, note lines)');
{
  const bsrc = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
  const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  // the wiring pins
  ok(/const added = by !== 'agent' && origin === 'chosen' \? addConversation\(p, browserKey, facts, \{ remote \}\) : null;/.test(ksrc) && /if \(by === 'user'\) \{ added = addConversation\(p, browserKey, facts\); if \(added\) commit\(\); \}/.test(ksrc), 'WIRING: setPin (the user\'s explicit pick) and the UI\'s attach call the ONE add (addConversation)');
  const rsrc2 = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
  ok(/return B\.agentDigestView\(k\.list\(\), agentFactsOf\(f\), \(id\) => k\.profile\(id\)\);/.test(rsrc2) && /agentProfileView\(profileOf\(row\.id\) \|\| row, facts/.test(bsrc) && /res\.json\(\{ \.\.\.agentDigest\(k, f\), me: k\.statusFor\(f\.browserKey\), \.\.\.\(linked && linked\.length \? \{ linked \} : \{\}\) \}\)/.test(rsrc2), 'WIRING: the agent\'s profiles route answers the ONE PURE agent view (every row through agentProfileView, other conversations\' rows reduced)');
  // identity verify r2 (2026-09-28): the remote fence's wiring — the keeper's dep, ws-create's flag, the agent answers' view
  const wsrc0 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const wscsrc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok(/remoteKeys: \(\) => new Set\(\[\.\.\.activeSessions\.values\(\)\]\.filter\(\(s\) => s && s\._browserKey && \(s\.hostId \|\| s\.host \|\| s\._browserVariant === 'H'\)\)/.test(wsrc0) && /setPin\(bk\.key, pin\.profileId, \{ origin: pin\.origin, remote: !!data\.hostId \}\)/.test(wscsrc), 'WIRING (identity verify r2): the wiring hands the keeper the remote sessions\' keys; ws-create\'s explicit pick names a remote spawn');
  ok((rsrc2.match(/attachAnswer\(r, \{ cdp: req\.body\?\.wrapper === true, agent: agentFactsOf\(f\) \}\)/g) || []).length === 3 && /async function resolveForJob\(req, res, k, f\) \{[\s\S]{0,1400}attachAnswer\(r, \{ cdp: req\.body\?\.wrapper === true, agent: agentFactsOf\(f\) \}\)/.test(rsrc2) && /if \(f\.remote\) \{ const rr = B\.remoteSessionRefusal/.test(rsrc2) && /const remote = !!\(s\.hostId \|\| s\.host \|\| s\._browserVariant === require\('\.\.\/browser-profiles\.js'\)\.VARIANTS\.H\);/.test(rsrc2), 'WIRING (identity verify r2): the agent\'s `use` and `resolve` answers ride attachAnswer with the asker\'s facts; pinAnswer refuses a remote session; sessionFacts names `remote`');
  const tsrc = fs.readFileSync(path.join(REPO, 'src/routes/browser-trace.js'), 'utf8');
  const wrsrc = fs.readFileSync(path.join(REPO, 'src/who-rows.js'), 'utf8');   // 主开发 r7703: the PATCH hands its rows to the ONE resolver
  ok(/keyForPickedSession: typeof ctx\?\.keyForPickedSession === 'function' \? ctx\.keyForPickedSession : null/.test(tsrc) && /await keyForPickedSession\(r\.session\)/.test(wrsrc) && /knownKeys\.push\(\.\.\.wr\.knownKeys\)/.test(tsrc) && /k\.updateProfile\(req\.params\.id, patch, \{ knownKeys \}\)/.test(tsrc), 'WIRING: the PATCH resolves picked sessions through the ONE resolver and hands the keeper the keys it resolved');
  const wsrc = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/if \(!hit\) return \{ ids: \[\], unreadable: false, live: false \};/.test(wsrc) && /live: r\.live !== false/.test(ksrc) && /live: !!u\.sessionId/.test(tsrc), 'WIRING (2026-09-28): the wiring\'s taskIdsForKey says `live: false` for a key no session carries, the keeper reads it, GET …/use carries `live` per holder');
  // THE CENSUS: no `pinned:` / `by:` admission input and no dated-pin reader is left in src/ (a pin never authorizes)
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  const offenders = [];
  for (const f of walk(path.join(REPO, 'src'))) {
    const code = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const m of code.matchAll(/\b(?:mayAttach|decideAttach)\(([^)]{0,300})\)/g)) if (/\bpinned\s*:|\bby\s*:/.test(m[1])) offenders.push(path.relative(REPO, f) + ': ' + m[0].slice(0, 90));
    if (/\buserPinned\s*\(|\buserPinAuthorizes\s*\(|\blatePinAt\b/.test(code)) offenders.push(path.relative(REPO, f) + ': a dated-pin reader');
  }
  ok(!offenders.length, 'CENSUS: no `pinned:` / `by:` argument to mayAttach / decideAttach and no dated-pin reader (userPinned / userPinAuthorizes / latePinAt) anywhere in src/', offenders);
  // THE <select> CENSUS of the panel (the principal picker's rule, beside test-principal-picker's): no native select in the
  // Agent browser panel — the 2.369.194 row's `bprof-scope-select` is the pre-fix control
  const judgeSel = (src) => [...src.matchAll(/createElement\('select'\)[^\n]*|el\('select'[^\n]*/g)].map((m) => m[0].slice(0, 80));
  ok(!judgeSel(fs.readFileSync(path.join(REPO, 'src/lib/browser-trace-view.js'), 'utf8')).length && !judgeSel(fs.readFileSync(path.join(REPO, 'src/lib/browser-who-dialog.js'), 'utf8')).length, 'the panel and the dialog build NO native <select> — "who" is the principal picker');
  ok(judgeSel("const sel = document.createElement('select'); sel.className = 'bprof-scope-select';\n").length === 1, 'CONTROL: the 2.369.194 row\'s select (planted) IS flagged by the same judge');
  let pre = null;
  try { pre = (await new Promise((res) => execFile('git', ['show', '371642a4:src/lib/browser-trace-view.js'], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 24 }, (err, out) => res(err ? null : out)))); } catch { pre = null; }
  if (pre) ok(judgeSel(pre).length >= 1 && /bprof-scope-select/.test(pre), 'CONTROL: the 2.369.194 browser-trace-view.js itself (git 371642a4) is flagged — the census has teeth on the real shape');
  else console.log('  SKIP (371642a4 is not reachable in this checkout — the planted control stands alone)');
  // THE NOTE-LINE CENSUS (the naive-user verifier, 2026-09-28): the who dialog wrote its "will lose it" and empty-list
  // sentences with `lose.querySelector('span')` — a WARNING note's first span is the alert glyph (line-height:0), so the
  // sentence became a 0 px line overlapping the next and running off the phone. Every noteLine() is re-worded through
  // noteText() (its own text span) — never through a bare span selector — in every file of src/lib.
  const judgeNotes = (src) => {
    const out = [];
    for (const m of src.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*noteLine\(/g)) {
      const v = m[1];
      if (new RegExp('\\b' + v + '\\.(?:querySelector|firstElementChild|firstChild|children\\[0\\]|childNodes\\[0\\])').test(src.replace(/\/\/.*$/gm, ''))) out.push(v); // stale-pins: kept — a word of this census's alternation (noteLine children), not a pin of a product line
    }
    return out;
  };
  const libDir = path.join(REPO, 'src/lib');
  const noteOffenders = fs.readdirSync(libDir).filter((f) => f.endsWith('.js')).flatMap((f) => judgeNotes(fs.readFileSync(path.join(libDir, f), 'utf8')).map((v) => f + ': ' + v));
  const wd = fs.readFileSync(path.join(libDir, 'browser-who-dialog.js'), 'utf8');
  ok(!noteOffenders.length && /noteText\(lose, /.test(wd) && (wd.match(/noteText\(refusal, /g) || []).length === 2 && /refuse = \(words\) => \{ noteText\(refusal, words\);/.test(wd), 'NOTE-LINE CENSUS: no noteLine() in src/lib is re-worded by reaching into its children — the who dialog writes both sentences through noteText() (a refusal by its one `refuse`)', noteOffenders);
  const preWho = wd.replace(/noteText\(lose, ([^;]*)\);/, "lose.querySelector('span').textContent = $1;");
  ok(preWho !== wd && judgeNotes(preWho).includes('lose'), 'CONTROL: the pre-fix write (`lose.querySelector(\'span\').textContent = …`) is flagged by the same judge');
  const CC = fs.readFileSync(path.join(libDir, 'channel-chrome.js'), 'utf8');
  ok(/s\.className = 'chan-note-text';/.test(CC) && /querySelector\(':scope > \.chan-note-text'\)/.test(CC), 'noteLine() names its text span and noteText() writes only there');
}

console.log('— ④g T1 (b) the keeper\'s source walks the ladder in that order (source pins)');
{
  // ── T1 (b) the keeper's source walks the ladder in that order (positions, grep-derived) ──
  const ksrcG = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const at = (re, from = 0) => { const i = ksrcG.slice(from).search(re); return i < 0 ? -1 : i + from; };
  const cpl = at(/async function clearProfileLock\(/), endAt = at(/const r = await endProcess\(v\.pid, facts\.holder\.starttime\);/, cpl), clrAt = at(/clearEndedOrphanLock\(p, p\.dir, v\.pid\)/, endAt);
  const startAt = at(/const lk = await clearProfileLock\(p, ns, prevRec\);/), launchAt = at(/const r = await rt\.launch\(ns, \{ dir: p\.dir/, startAt), postAt = at(/lockRefusalAfterLaunch\(p, prevRec\)/, launchAt);
  const healAt = at(/function healBrowser\(/), hEnd = at(/const e = await endProcess\(v\.pid, f\.holder\.starttime\);/, healAt), hClr = at(/clearEndedOrphanLock\(p, p\.dir, v\.pid\)/, hEnd), hFail = at(/if \(!c\.ok\) \{ setClosed\(rec, c\.refusal\); commit\(\); return null; \}/, hClr);
  ok(cpl > 0 && endAt > cpl && clrAt > endAt && startAt > 0 && launchAt > startAt && postAt > launchAt && healAt > 0 && hEnd > healAt && hClr > hEnd && hFail > hClr, '④g T1 the keeper walks the ladder in order at the start (verdict → end → clear → launch → post-launch) and at the heal (verdict → end → clear → a failed clear closes by name)', { cpl, endAt, clrAt, startAt, launchAt, postAt, healAt, hEnd, hClr, hFail });
  const ephStart = at(/const lk = await clearProfileLock\(p, ns, prev\);/), ephLaunch = at(/const r = await rt\.launch\(null, \{ idleMs: launchIdle/, ephStart), ephPost = at(/lockRefusalAfterLaunch\(p, prev\)/, ephLaunch);
  ok(ephStart > 0 && ephLaunch > ephStart && ephPost > ephLaunch, '④g T1 …and the ephemeral start walks the same order (verdict → launch → post-launch)', { ephStart, ephLaunch, ephPost });
}

console.log('— ④g THE CENSUS OF SAID THINGS (one wording per event, its sites counted)');
{
  // ── the CENSUS OF SAID THINGS: one wording per event, its sites counted (grep-derived over the four files) ──
  const srcOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const count = (f, needle) => srcOf(f).split(needle).length - 1;
  const SAID = [
    ['the takeover', 'src/server/browser-keeper.js', 'the lock named a previous name of this machine — taken over (', 1],   // B-ae8c (r12110 (6)): the name by its kind
    ['the takeover that could not remove', 'src/server/browser-keeper.js', 'the lock named a previous name of this machine but could NOT be removed', 1],
    ['the ended orphan\'s lock removed', 'src/server/browser-keeper.js', '${v.whyJournal || v.why} — ${removed.length ? removed.join', 1],   // B-ae8c: the verdict's journal twin (each host by its kind)
    ['the ended orphan\'s lock that could not be removed (r3 F1)', 'src/server/browser-keeper.js', '${v.whyJournal || v.why} but could NOT be removed', 1],
    ['a lock that is no longer the orphan\'s (r3 F2)', 'src/server/browser-keeper.js', 'after ending its own orphaned browser pid ${endedPid}, ${v.whyJournal || v.why}', 1],
    ['the orphan ended before a launch', 'src/server/browser-keeper.js', 'ended its own orphaned browser pid ${v.pid} before launching', 1],
    ['the orphan ended before a heal', 'src/server/browser-keeper.js', 'ended its own orphaned browser pid ${v.pid} before healing', 1],
    ['the directory taken while launching (r2 F1; the named + the ephemeral start + the attach road\'s post-launch line, B-ae8c r12135)', 'src/server/browser-keeper.js', 'the directory was taken while launching', 3],
    ['a previous name\'s lock reached the launch (r3 F3; the named start, its birth death, the ephemeral start, the attach road\'s post-launch line — B-ae8c r12135)', 'src/server/browser-keeper.js', 'reached the launch (taken over now)', 4],
    ['the directory held at a birth death', 'src/server/browser-keeper.js', 'the directory is held by somebody else', 1],
    ['the queued wait (r2 F3)', 'src/server/browser-keeper.js', 'a tab bind waits for the one in flight', 1],
    ['detached while queued (r2 F2)', 'src/server/browser-keeper.js', 'detached while waiting to bind a tab', 1],
    ['the rebind: the only tab', 'src/server/browser-keeper.js', "bound to the browser's only tab", 1],
    ['the rebind: a new tab (plain + mediated)', 'src/server/browser-keeper.js', 'a new tab bound', 2],
    ['PURE: the ended orphan\'s lock (the clear\'s why)', 'src/browser-profiles.js', "the ended orphan's lock named this machine's previous name ${host}", 1],
    ['PURE: not the orphan ended', 'src/browser-profiles.js', 'not the orphan ended (pid ${endedPid})', 2],   // B-ae8c: the why and its journal twin
    ['PURE: a lock at a pid alive here is not the ended orphan\'s (r4 census: printed through the leave line, uncounted)', 'src/browser-profiles.js', "that pid is alive here — not the ended orphan's lock", 2],
    ['PURE: a previous-name lock at an unreadable live pid (r4 census: printed through the refusal, uncounted — pre-r3)', 'src/browser-profiles.js', 'whose command line cannot be read (another user\'s process?) — not provably free', 2],
    ['r5 (S37): a directory\'s lineage forgotten — the directory is gone', 'src/server/browser-keeper.js', 'forgotten — the directory is gone', 1],
    ['r5 (S36): a directory\'s lineage KEPT through a read error (a flapping PVC)', 'src/server/browser-keeper.js', 'kept — the directory cannot be read right now', 1],
    ['r5 (S34): the bound\'s evictions said', 'src/server/browser-keeper.js', 'forgotten at the ${B.DIR_HOSTS_MAX} bound (the oldest remembered)', 1],
    ['r5 (S42b): a lineage re-keyed to the directory\'s real path', 'src/server/browser-keeper.js', 'is remembered under its real path', 1],
    ['PURE: the previous-host verdict', 'src/browser-profiles.js', "names this machine's previous name, ${lockHost}", 1],
    ['PURE refusal: another machine\'s name', 'src/browser-profiles.js', "is locked under another machine's name", 1],
    ['PURE refusal: could not remove (the takeover + the ended orphan\'s + the previous start\'s — B-079b N5b, r6936 (b))', 'src/browser-profiles.js', 'and VibeSpace could not remove the lock', 3],
    ['PURE refusal: still locked, its own browser ended (r3 F1)', 'src/browser-profiles.js', 'is still locked under this machine', 1],
    ['PURE refusal: taken over now (r3 F3)', 'src/browser-profiles.js', 'VibeSpace took the lock over now; run the command again', 1],
    ['the agent\'s note (the restart)', 'src/browser-tabs.js', 'your tab from the previous run is gone', 1],
    ['the agent\'s note (a new tab)', 'src/browser-tabs.js', 'a new tab was opened and bound for', 1],
    ['the route puts an undelivered note back (r3 F4; `use` + `resolve`, the two routes that attach)', 'src/routes/browser.js', 'k.restoreRebound(', 2],
    ['zh: renamed from', 'src/lib/i18n-zh.js', '"renamed from {host}"', 1],
    ['ja: renamed from', 'src/lib/i18n-ja.js', '"renamed from {host}"', 1],
  ];
  const offs = SAID.map(([name, f, needle, n]) => ({ name, got: count(f, needle), n })).filter((x) => x.got !== x.n);
  ok(!offs.length, `④g THE CENSUS OF SAID THINGS: ${SAID.length} sentences, each ONE wording at its counted sites (grep-derived)`, offs);
}

console.log('— ④k verify r9 (⑤): the lineage ledger has no product reader');
{
    const ksrc8 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    // ── verify r9 (⑤): the ledger has NO product reader — a torn line can abort nothing (the keeper appends and rotates whole lines; the only parsers are suites) ──
    { let names = []; try { names = execFileSync('git', ['-C', REPO, 'grep', '-l', 'browser-lineage-journal', '--', 'src', 'data/bin', 'server.js'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean); } catch (e) { names = ['(git grep failed: ' + (e && e.message) + ')']; }
      const ledgerParse = /JSON\.parse\([^;\n]*(LINEAGE_LEDGER|lineage-journal)/.test(ksrc8);
      ok(names.length === 1 && names[0] === 'src/server/browser-keeper.js' && !ledgerParse, `④k verify r9 (⑤): the lineage ledger is named by exactly ONE product file (the keeper: append + whole-line rotation) and parsed by none — ${names.join(', ')}`); }
}

console.log('B-ae8c (主开发 r12136 (1)): a keeper throw whose message carries the profile\'s label carries a CODE (source pin, acorn)');
{
  // the keeper's journal prints a caught error BY ITS CODE where it has one, else its message as the error gives it (an error with no
  // code is the tree's own fault, its message the only trace): safe only while every throw whose message can open with the profile's
  // label (a name a person gave) carries a code — this pin keeps it true, over every ThrowStatement of the file
  const acorn = require('acorn');
  const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const CODED = new Set(['namedError', 'failed', 'refused', 'refuse', 'tqUnread', 'unread']);   // the keeper's code-carrying constructors (their definitions: the next leg)
  const emptyArg = (a) => !a || (a.type === 'Literal' && (a.value === '' || a.value == null)) || (a.type === 'Identifier' && a.name === 'undefined') || (a.type === 'TemplateLiteral' && a.expressions.length === 0 && a.quasis.every((q) => q.value.cooked === ''));
  const coded = (n) => {
    if (!n) return false;
    if (n.type === 'AwaitExpression') return coded(n.argument);
    if (n.type === 'ConditionalExpression') return coded(n.consequent) && coded(n.alternate);
    if (n.type !== 'CallExpression') return false;
    if (n.callee.type === 'Identifier' && CODED.has(n.callee.name)) return !emptyArg(n.arguments[0]);
    if (n.callee.type === 'MemberExpression' && n.callee.object.name === 'Object' && n.callee.property.name === 'assign') return n.arguments.slice(1).some((o) => o.type === 'ObjectExpression' && o.properties.some((pp) => pp.key && (pp.key.name === 'code' || pp.key.value === 'code') && !emptyArg(pp.value)));
    return false;
  };
  const uncodedLabelThrows = (src) => {
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true });
    const out = [];
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.type === 'ThrowStatement' && n.argument) { const t = src.slice(n.argument.start, n.argument.end); if (/\blabel\b/.test(t) && !coded(n.argument)) out.push(t.slice(0, 140)); }
      for (const k of Object.keys(n)) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k]);
    };
    walk(ast); return out;
  };
  const got = uncodedLabelThrows(KSRC);
  ok(got.length === 0, `B-ae8c (r12136 (1)): every throw of src/server/browser-keeper.js whose message carries the profile's label carries a CODE (${got.length} without one)`, got);
  const defs = ['refuse', 'tqUnread', 'unread', 'failed', 'refused'].map((nm) => [nm, [...KSRC.matchAll(new RegExp(`const ${nm} = (?:async )?\\([^)]*\\) => (?:\\{[^\\n]*?)?(?:namedError|failed)\\(`, 'g'))].length]);
  ok(defs.every(([, c]) => c >= 1), `…and each code-carrying helper the pin trusts is built over namedError / failed (${defs.map(([nm, c]) => nm + ' ×' + c).join(', ')})`, defs);
  // RED (a copy, never src/): a throw carrying the label with NO code, and a coded constructor handed an EMPTY code — each named
  const ANCHOR = '    const rv = removeVerdict(id);';
  ok(KSRC.split(ANCHOR).length === 2, 'RED setup: the anchor the plants go after is in the keeper once');
  const noCode = KSRC.replace(ANCHOR, ANCHOR + "\n    if (p.label === '\\u0000planted') throw new Error(`\"${p.label}\" planted, with no code`);");
  ok(noCode !== KSRC && uncodedLabelThrows(noCode).length === 1, 'RED: a planted throw that carries the label and NO code is named by the pin');
  const emptyCode = KSRC.replace(ANCHOR, ANCHOR + "\n    if (p.label === '\\u0000planted') throw namedError('', `\"${p.label}\" planted, an empty code`);");
  ok(emptyCode !== KSRC && uncodedLabelThrows(emptyCode).length === 1, 'RED: a planted coded constructor handed an EMPTY code is named by the pin');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
