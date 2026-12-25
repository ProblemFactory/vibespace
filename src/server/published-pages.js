'use strict';
// Published pages — VibeSpace-hosted shareable HTML (2.364.0, owner request
// "接管 artifact 的部分": the /design canvas skill publishes to claude.ai
// artifacts, which the owner could not share outward; the canvas HTML is a
// self-contained local file, so the instance can host it itself).
//
// Model mirrors the 2.359.0 path-mount lock: every page is PRIVATE by default
// (VibeSpace login = the only gate), a per-page `public` flag opens it to
// anyone with the link. Serving is snapshot-based: publish COPIES the source
// file into data/published-pages/<id>.html — a later "publish" of the same
// source path UPSERTS the same id (stable share URL across design iterations).
//
// SECURITY (load-bearing, do not weaken): pages are arbitrary user HTML with
// scripts, served from the APP ORIGIN. Every /p response carries
// `Content-Security-Policy: sandbox allow-scripts …` — the sandbox directive
// gives the document an OPAQUE origin: no cookies, no same-origin /api reach,
// no frame-ancestor escape. Without that header this feature would be stored
// XSS against the owner's own session. The canvas payload's own nested
// preview iframes keep working (postMessage-only by design).
const fs = require('fs');
const FC = require('../fd-close.js');   // B-ddf3 unit 3 (r4634): a sync the file system does not do lands, said once (syncUnsupportedLands)
const path = require('path');
const DOOR = require('../mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const SR = require('../store-read.js');
const { fileReader } = require('./file-reply.js');   // 主开发 r10528 (small): the file reply's helper loaded with this module — never read from disk on the hub's loop at a first request
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): published-pages.json under the store-read law
const PAGES_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.pages === undefined || Array.isArray(v.pages)) && (v.gone === undefined || Array.isArray(v.gone));
const HELD_CODE = 'pages_unread';
/** a visitor of a share link while the list is held: never «not found» / «unpublished» — the page may well be there */
const HELD_VISIT = 'This page cannot be shown right now: the server cannot read its list of published pages. Nothing is lost — try the link again in a few minutes.';

const ID_RE = /^pg[a-z0-9]{10}$/;
// B-f694 verify r1: the Pages list's routes are the USER's (any page, no ask) — an agent token (vsst_ / jbt_) is refused
// there, or `vibespace-page`'s own-pages rule and its ask were one curl away on an instance without a password (the default)
const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
const PAGE_LIST_IS_USERS = 'changing or taking down a page from the Pages list is the user\'s act — an agent token cannot; for a page your conversation published use `vibespace-page visibility <page> public|private` or `vibespace-page unpublish <page>`';
const GONE_MAX = 5000; // B-f694: unpublished ids remembered for the 410 (≈ 50 B each)
const MAX_BYTES = 25 * 1024 * 1024;
// B-ddf3 (主开发 r5760, round w6b1837ef): a LANDING THAT NEVER ENDS (the source's storage stopped answering after the liveness
// check, or the data folder's) is refused BY NAME after this bound — the SafeFs copy's own deadline (src/safe-fs.js, 120 s a copy) — so
// the source's order goes on to the next asked write; the late landing renames nothing (it reads its own `live` mark after every step)
const LAND_MS = 120000;
const COPY_CHUNK = 256 * 1024;   // the person's file copied by the thread pool in reads of this size into the page's OWN temp
const CSP = "sandbox allow-scripts allow-popups allow-downloads allow-modals allow-forms";

// NON-HTML SNAPSHOTS (owner ruling 8(c), the SendUserFile channel). The store
// was HTML-only end to end: publishContent wrote `<id>.html` and serveRaw sent
// `res.type('html')` + the script prelude. A screenshot or a PDF the agent
// hands the user is the SAME product idea (a session-owned, private-by-default
// link the front end can point at), so a record may now name its own media
// type — and everything that made the HTML path safe gets STRICTER, not looser:
//   · the type is normalized through this allowlist; anything unknown becomes
//     application/octet-stream (never a sniffed type, never the caller's string),
//   · `X-Content-Type-Options: nosniff` so the browser cannot upgrade bytes we
//     called an image into a document,
//   · the SAME sandbox CSP (opaque origin, no cookies, no same-origin reach),
//     minus `allow-scripts` — a non-HTML snapshot has no legitimate script,
//   · `Content-Disposition: inline` ONLY for the types below; everything else
//     downloads. SVG is deliberately NOT inline: it is a scriptable document.
// A record with NO mediaType is exactly what it always was — the HTML page,
// byte-identical behaviour including the compat prelude.
const MEDIA_TYPES = new Map([
  ['image/png', { inline: true }], ['image/jpeg', { inline: true }], ['image/gif', { inline: true }],
  ['image/webp', { inline: true }], ['image/avif', { inline: true }], ['application/pdf', { inline: true }],
  ['text/plain', { inline: true }],
  ['image/svg+xml', { inline: false }], // scriptable document — download only
  ['application/octet-stream', { inline: false }],
]);
const NON_HTML_CSP = 'sandbox; default-src \'none\'';
function normalizeMediaType(v) {
  const s = String(v == null ? '' : v).toLowerCase().split(';')[0].trim();
  if (!s || s === 'text/html') return '';                       // '' = the HTML page path, unchanged
  return MEDIA_TYPES.has(s) ? s : 'application/octet-stream';
}
/** Extension of the snapshot file for a record — HTML keeps `.html` so every
 *  existing page and every existing on-disk snapshot resolves unchanged. */
function snapExt(rec) { return rec && rec.mediaType ? '.bin' : '.html'; }
/** ASCII-safe filename for Content-Disposition (a header is not UTF-8). */
function dispositionName(name) {
  return String(name || 'file').replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'file';
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// COMPAT PRELUDE (2.366.1) — two browser capabilities a hosted page cannot
// assume, both measured against a real canvas on a real LAN address:
//
// 1. crypto.randomUUID EXISTS ONLY IN A SECURE CONTEXT. VibeSpace is normally
//    reached over plain http on a hostname/LAN IP/Tailscale address, which is
//    NOT potentially-trustworthy — so randomUUID is undefined there, and the
//    canvas editor (which mints ids with it) hangs every artboard on
//    "Loading artboard…" forever. It worked only over 127.0.0.1, which Chrome
//    treats as trustworthy — which is exactly why testing on loopback proved
//    nothing (owner: "你用的是你发给我的链接访问的吗？"). getRandomValues has no
//    such gate, so the polyfill is a real v4 UUID, not a Math.random stand-in.
// 2. An opaque-origin document (our sandbox CSP) THROWS on localStorage /
//    sessionStorage access. The editor reads UI prefs during render, so every
//    boot logged a SecurityError storm. Hosted pages are view-only, so an
//    in-memory store is the honest equivalent.
//
// Injected at serve time — the stored snapshot stays byte-faithful — and only
// where the capability is genuinely missing, so a page opened over https (or
// on loopback) still uses the browser's own implementations.
const COMPAT_PRELUDE = `<script>(function(){function mk(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,String(k))?m[String(k)]:null},setItem:function(k,v){m[String(k)]=String(v)},removeItem:function(k){delete m[String(k)]},clear:function(){m={}},key:function(i){var ks=Object.keys(m);return i<ks.length?ks[i]:null},get length(){return Object.keys(m).length}}}['localStorage','sessionStorage'].forEach(function(n){var ok=false;try{window[n].getItem('__vs');ok=true}catch(e){}if(!ok){try{Object.defineProperty(window,n,{value:mk(),configurable:true})}catch(e){}}});try{if(window.crypto&&typeof crypto.getRandomValues==='function'&&typeof crypto.randomUUID!=='function'){var g=function(){var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var h=[];for(var i=0;i<16;i++){h.push((b[i]+256).toString(16).slice(1))}return h[0]+h[1]+h[2]+h[3]+'-'+h[4]+h[5]+'-'+h[6]+h[7]+'-'+h[8]+h[9]+'-'+h[10]+h[11]+h[12]+h[13]+h[14]+h[15]};Object.defineProperty(crypto,'randomUUID',{value:g,configurable:true,writable:true})}}catch(e){}})();</script>`;
const STORAGE_SHIM = COMPAT_PRELUDE; // pre-2.366.1 name

/** Put the prelude FIRST so it runs before any of the page's own scripts. */
function injectShim(buf) {
  const head = buf.indexOf('<head');
  const close = head < 0 ? -1 : buf.indexOf('>', head);
  if (close < 0) return Buffer.concat([Buffer.from(COMPAT_PRELUDE), buf]);
  return Buffer.concat([buf.subarray(0, close + 1), Buffer.from(COMPAT_PRELUDE), buf.subarray(close + 1)]);
}

function create({ dataDir, requestAuthed = () => true, publicUrl = () => null, log = () => { }, onPublished = null, landMs = LAND_MS }) {
  const storeFile = path.join(dataDir, 'published-pages.json');
  const pagesDir = path.join(dataDir, 'published-pages');
  let store = { pages: [] };
  let shimCache = { key: null, buf: null }; // one transformed copy per snapshot
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no page
  // published» and the next publish, rename, flag or removal wrote over the file: every share link a person gave out answered
  // 404 (a republish mints a new id). HELD: every change is refused by name (503 pages_unread), nothing is written over it, a
  // share link answers 503 «cannot be shown right now» (never 404 / 410), the Publish dialog says why, and the file is read
  // again off the loop; torn bytes are kept aside once per content, then it starts empty. A restart while held reads the same
  // file again. NO REMOVER reads its silence: the snapshots under published-pages/ are deleted only by remove() and a
  // re-publish of the same record — never by a sweep of what the list does not name.
  const hold = HOLD.create({
    file: storeFile, valid: PAGES_SHAPE, code: HELD_CODE, aside: (mark) => storeFile + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its list of published pages right now (${h.code}); it reads it again by itself every few minutes. No page is lost: nothing is written over the list, every share link answers «cannot be shown right now» until it reads, and a publish is refused until then — press it again once it reads`,   // r3139 (c): the plain name, never a file under the data folder
    log: (s) => log('[pages] ' + s),
    onLift: (v) => { store = normalize(v || { pages: [] }); },
  });
  function normalize(s) {
    const st = s && typeof s === 'object' ? s : { pages: [] };
    if (!Array.isArray(st.pages)) st.pages = [];
    if (!Array.isArray(st.gone)) st.gone = [];
    for (const p of st.pages) if (p && !p.srcKey && p.srcPath) p.srcKey = 'local:' + p.srcPath;
    return st;
  }
  { let read; try { read = { text: fs.readFileSync(storeFile, 'utf-8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: PAGES_SHAPE });
    if (hold.start(a0) === 'data') store = a0.value || { pages: [] }; }
  store = normalize(store);
  const heldAnswer = () => ({ error: hold.words(), code: HELD_CODE, status: 503 });   // a change refused by name while held
  // B-f694: the ids of UNPUBLISHED pages (id + when, nothing else — a private page's name never reaches an anonymous
  // viewer), so a link someone still holds answers 410 "unpublished" instead of a bare 404. Newest GONE_MAX kept.
  // srcKey (2.366.0): the upsert identity. File publishes are `local:<abs>`;
  // agent uploads are `<host|local>:<abs path on that machine>` — the same
  // design re-published from the same working file keeps its URL anywhere.
  // B-574d (lane lg-store-writes, 主开发 r5680): THE SYNCED REPLACE (src/fd-close.js renameSynced) — the list's temp is synced once before
  // its rename, so a power loss never leaves published-pages.json empty or torn (every share link a person gave out answering 404);
  // a write that fails is said as before, the file keeping its last state
  const save = () => { if (!hold.writable('a page change')) return 'held'; try { FC.renameSynced(storeFile + '.tmp', storeFile, JSON.stringify(store, null, 2), { where: 'the published pages list (published-pages.json)', say: (l) => log('[pages] ' + l) }); } catch (e) { log('[pages] store save failed:', e.message); return (e && e.code) || 'a write error'; } return null; };   // held: nothing written over it
  // 主开发 r6559 (4): A LIST WRITE THAT FAILED is answered to the person BY NAME and memory is put back as the disk has it (the release
  // answered «published» / «removed» and the change was gone at a restart: a share link answering 404, a page taken down coming back)
  const listFailed = (code, what) => (code === 'held' ? heldAnswer() : { error: `the published pages list could not be written (${code}) — ${what}; try again`, code: 'list_write_failed', status: 500 });   // r6600: a write that failed, never «no such page»
  /** r6600: after a publish's list write — failed: a FIRST publish removes the page file it landed; a re-publish that changed the page's kind
   *  removes the new-kind file it landed (the old kind is put back onto its file, still there); else (landed) the other-kind twin goes */
  const afterList = async (failed, added, landed) => {
    if (failed) { if (added || landed.twin) await fs.promises.unlink(landed.file).catch(() => { }); return; }
    if (landed.twin) await fs.promises.unlink(landed.twin).catch(() => { });
  };
  const fieldsOf = (rec, keys) => Object.fromEntries(keys.map((k) => [k, rec[k]]));
  const putFields = (rec, was) => { for (const [k, v] of Object.entries(was)) { if (v === undefined) delete rec[k]; else rec[k] = v; } };
  const KEPT = ['name', 'public', 'size', 'updatedAt', 'mediaType', 'sessionId', 'conversationId'];
  const mintId = () => 'pg' + Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
  // An absolute share URL needs an origin the server does NOT know by itself.
  // Exactly two sources are legitimate:
  //   1. agentd.publicUrl — the address the OWNER declared for this instance;
  //   2. the Host of the request ASKING for the URL — correct only because
  //      that same browser is the one that will open/copy it.
  // NEVER a remembered origin: 2.366.0 stored "the last browser origin" and
  // handed it to an AGENT, which put `http://<this box's hostname>:3456/p/…`
  // in a chat reply — that hostname is a 127.0.1.1 /etc/hosts entry, so it
  // resolved here and nowhere else, and the owner got "can't load" on their
  // own laptop. A stored origin is a guess about a device that is not asking.
  // With no request and no publicUrl the honest answer is the RELATIVE path;
  // browsers join it with location.origin, and the CLI says so out loud.
  const originOf = (req) => {
    try {
      if (!req) return '';
      // the request's own origin — THE one rule (src/write-origin.js, lane owner-write-origin): forwarded proto/host first
      return require('../write-origin.js').ownOriginOf(req.headers, { encrypted: req.protocol === 'https' || !!(req.socket && req.socket.encrypted) });
    } catch { return ''; }
  };
  const urlFor = (id, req) => {
    const base = String(publicUrl() || originOf(req) || '').replace(/\/+$/, '');
    return base + '/p/' + id;
  };

  const pub = (p, req) => ({ id: p.id, name: p.name, srcPath: p.srcPath, srcKey: p.srcKey, public: !!p.public, size: p.size, createdAt: p.createdAt, updatedAt: p.updatedAt, url: urlFor(p.id, req), path: '/p/' + p.id, sessionId: p.sessionId || null, conversationId: p.conversationId || null, mediaType: p.mediaType || '' });
  const notify = (page, extra) => { try { onPublished && onPublished(page, extra || {}); } catch (e) { log('[pages] onPublished failed:', e.message); } };

  /** Copy-in publish; upserts by srcPath so a re-published design keeps its
   *  share URL. → Promise<the public record or {error}>. B-ddf3 (lane bl-vault, 主开发 r5680): the person's own Publish copied its snapshot
   *  IN PLACE on the hub's loop (copyFileSync over the page's file: no temp, no sync — a power loss mid-copy left a torn page under its
   *  share link); it now lands through the SAME door as an agent's publish (landPage: a temp written through the thread pool, synced
   *  once, renamed) in the SAME order of its source (inOrder: one source, one page, whoever publishes) */
  function publish(args = {}) {
    const abs = path.resolve(String((args && args.srcPath) || ''));
    return inOrder('local:' + abs, () => publishNow({ ...args, abs }));
  }
  async function publishNow({ abs, name, makePublic, req }) {
    if (hold.held()) return heldAnswer();
    if (DOOR.blocked(abs)) return { error: DOOR.sentenceFor(abs) };   // B-afc4: a file on a storage that is not answering
    let st;
    try { st = fs.statSync(abs); } catch (e) { return { error: e && e.code === 'EVSMOUNTSYNC' ? `${e.message} (${e.mount}) — copy the page to a local folder to publish it` : 'file not found: ' + abs }; } // lane hub-fuse-sync-guard: a refusal by name
    if (!st.isFile()) return { error: 'not a file: ' + abs };
    if (st.size > MAX_BYTES) return { error: `file too large (${Math.round(st.size / 1024 / 1024)}MB > ${MAX_BYTES / 1024 / 1024}MB)` };
    if (!/\.html?$/i.test(abs)) return { error: 'only .html pages can be published' };
    const srcKey = 'local:' + abs;
    const rec0 = store.pages.find((p) => p.srcKey === srcKey);
    const draft = rec0 || { id: mintId(), srcPath: abs, srcKey, public: false, createdAt: Date.now() };
    // snapshot FIRST — a failed copy must not mutate flags/store (a broken republish otherwise flipped a private page public; review-caught)
    const landed = await landPage({ key: srcKey, rec: rec0, draft, ext: '.html', file: abs });
    if (!landed.ok) return landed.answer;
    let { rec } = landed; const { replaced } = landed;
    const added = !rec, was = rec ? fieldsOf(rec, KEPT) : null;
    if (!rec) { rec = draft; store.pages.push(rec); }
    delete rec.mediaType;   // the person's Publish is an .html page (a page that was binary content keeps no stale kind: landPage removed its twin)
    rec.name = String(name || rec.name || path.basename(abs, path.extname(abs))).slice(0, 120);
    if (makePublic !== undefined) rec.public = !!makePublic;
    rec.size = landed.size;   // r5760 (c): the LANDED file's bytes, never a size read before the copy
    rec.updatedAt = Date.now();
    { const failed = save(); if (failed) { if (added) store.pages.splice(store.pages.indexOf(rec), 1); else putFields(rec, was); await afterList(failed, added, landed); return listFailed(failed, added ? 'the page is not published' : landed.twin ? 'nothing was changed' : 'its listing is unchanged (its new content is already in place)'); } }   // r6600: memory put back FIRST, then the file it landed removed
    notify(pub(rec), { replaced });
    await afterList(null, added, landed);   // r6600: the other-kind twin goes only now, once the list landed
    if (!store.pages.some((p) => p.id === rec.id)) { await fs.promises.unlink(landed.file).catch(() => { }); return { error: 'the page was taken down while it was being published — not published' }; }   // a take-down during the twin's removal stays down: read AFTER the last await (r4675 / w7e5c5694's shoulds)
    return { page: { ...pub(rec, req), replaced } };
  }

  // THE PAGE's LANDING AND ITS SETTLE — ONE door for both publish roads (B-ddf3, lane bl-vault: r4361 / r4634 / r5680 / r5760). The bytes
  // go into the page's OWN temp `<id>.<n><ext>.tmp` — made by this door, its mode the one every page gets, never the source's (r5760: a
  // copy kept a 0444 source's mode and its sync's open was refused) — through the thread pool: an agent's `buf` written, or the person's
  // own `file` read in COPY_CHUNK reads (never copyFileSync on the loop; MAX_BYTES held as it lands); the temp is synced ONCE (a file system with no sync lands,
  // said once) and renamed over `fp` — never on the hub's loop; a failed write or sync is a failed publish said by name, nothing renamed.
  // Then the list as it stands NOW (the write left the loop): a hold that began meanwhile records nothing; a page TAKEN DOWN meanwhile
  // stays down (its content just written removed again); a row of this source that appeared meanwhile (a lift's new read of the list) IS
  // the page: ADOPTED, never a second row of one source. → { ok: false, answer } | { ok: true, rec (null: a new page), replaced, adopted }
  // THE BOUND (r5760 (a)): landPage races its landing against `landMs`; past it the press is answered by name and the order goes on,
  // and the landing, whenever its storage answers again, reads `live` after each step: off, it removes its own temp and renames nothing
  let landSeq = 0;
  async function landPage(args) {
    const live = { on: true };
    let timer = null;
    const late = new Promise((resolve) => {
      timer = setTimeout(() => { live.on = false; resolve({ ok: false, answer: { error: `the page was not published: writing it did not finish within ${landMs >= 1000 ? `${Math.round(landMs / 1000)} s` : `${landMs} ms`} (the storage its file is on may not be answering) — nothing was replaced`, code: 'page_landing_slow' } }); }, landMs);
      if (timer.unref) timer.unref();
    });
    try { return await Promise.race([landNow(args, live), late]); } finally { clearTimeout(timer); }
  }
  async function landNow({ key, rec, draft, ext, buf = null, file = null }, live) {
    const prevExt = snapExt(rec), fp = path.join(pagesDir, draft.id + ext), tmp = path.join(pagesDir, `${draft.id}.${++landSeq}${ext}.tmp`);
    let replaced = !!rec, adopted = false, size = 0, twin = null;   // r6600: the other-kind twin, removed by the caller only once the list landed
    const gone = { ok: false, answer: null };   // a landing past its bound: its answer was given (landPage), nothing more is done
    try {
      await fs.promises.mkdir(pagesDir, { recursive: true });
      let h = null, fault = null, words = '';
      try { h = await fs.promises.open(tmp, 'w'); } catch (e) { fault = e; }   // the page's own temp, its own mode — for both roads
      if (h && !fault && file) {   // the person's Publish: its file read by the pool into the temp (a failed read says «copy failed», as it did)
        let src = null;
        try { src = await fs.promises.open(file, 'r'); } catch (e) { fault = e; words = 'copy failed: ' + e.message; }
        for (const chunk = Buffer.allocUnsafe(COPY_CHUNK); src && !fault && live.on;) {
          let n = 0;
          try { ({ bytesRead: n } = await src.read(chunk, 0, COPY_CHUNK, null)); } catch (e) { fault = e; words = 'copy failed: ' + e.message; break; }
          if (!n || !live.on) break;
          if ((size += n) > MAX_BYTES) { fault = Object.assign(new Error('EFBIG'), { code: 'EFBIG' }); words = `file too large (more than ${MAX_BYTES / 1024 / 1024}MB as it was copied)`; break; }
          try { for (let o = 0; o < n;) o += (await h.write(chunk, o, n - o)).bytesWritten; } catch (e) { fault = e; break; }
        }
        if (src) { const sc = await src.close().then(() => null, (x) => x); if (sc) console.warn(`[pages] a published file's read could not be closed (${sc.code || 'failed'})`); }   // read only: the page is not judged by it
      } else if (h && !fault) { try { await h.writeFile(buf); size = buf.length; } catch (e) { fault = e; } }
      if (h && !fault && live.on) { try { await h.sync(); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a published page', (l) => console.warn(`[pages] ${l}`))) fault = se; } }   // r4634: no sync at all lands, said once
      if (h) { const c = await h.close().then(() => null, (x) => x); if (!fault && c) fault = c; }
      if (!live.on) { await fs.promises.unlink(tmp).catch(() => { }); return gone; }   // past its bound: its temp removed, nothing renamed
      if (fault) { await fs.promises.unlink(tmp).catch(() => { }); return { ok: false, answer: { error: words || `the page could not be put on disk (${(fault && fault.code) || 'failed'}) — not published, nothing was replaced` } }; }
      await fs.promises.rename(tmp, fp);
    } catch (e) { return { ok: false, answer: { error: 'store failed: ' + e.message } }; }
    if (!live.on) return gone;   // answered by the bound meanwhile: the list is not touched by a landing nobody waits for
    if (hold.held()) { if (!rec) await fs.promises.unlink(fp).catch(() => { }); return { ok: false, answer: heldAnswer() }; }
    if (rec) {   // by its id (a lift may have read the list again into new rows)
      // A re-publish that CHANGES kind (html ⇄ binary) must not leave the old snapshot behind under the other extension — serveRaw picks
      // the file by the record's current mediaType, so a stale twin would be dead bytes on disk that a later flip would silently serve.
      // 主开发 r6600: the twin is removed only ONCE THE LIST LANDED (the caller's): a list write that fails puts the old kind back onto a file
      // that is still there; the caller reads the row again AFTER that removal (its last await) before it answers (the round's should,
      // r4675 / w7e5c5694)
      if (prevExt !== ext) twin = path.join(pagesDir, draft.id + prevExt);
      const cur = store.pages.find((p) => p.id === rec.id);
      if (!cur) { await fs.promises.unlink(fp).catch(() => { }); return { ok: false, answer: { error: 'the page was taken down while it was being published — not published' } }; }
      rec = cur;
    } else {
      // r4634 MUST 1: ONE SOURCE, ONE PAGE, WHOEVER PUBLISHES. A row of this source that appeared while the bytes were written (a lift's new
      // read of the list: both publish roads now share one order) IS the page: ADOPTED — the written, synced file renamed onto that row's
      // file, its other-kind twin removed — and this publish answers as a replace of it
      const appeared = store.pages.find((p) => p.srcKey === key);
      if (appeared) {
        const into = path.join(pagesDir, appeared.id + ext);
        if (!live.on) { await fs.promises.unlink(fp).catch(() => { }); return gone; }   // past its bound: no adoption for a landing nobody waits for
        try { await fs.promises.rename(fp, into); } catch (e) { await fs.promises.unlink(fp).catch(() => { }); return { ok: false, answer: { error: 'store failed: ' + e.message } }; }
        if (snapExt(appeared) !== ext) twin = path.join(pagesDir, appeared.id + snapExt(appeared));   // r6600: removed once the list landed (the caller's)
        if (!store.pages.some((p) => p.id === appeared.id)) { await fs.promises.unlink(into).catch(() => { }); return { ok: false, answer: { error: 'the page was taken down while it was being published — not published' } }; }   // taken down during the rename or its twin's removal (r4675 / w7e5c5694's shoulds): read AFTER the last await
        if (hold.held()) return { ok: false, answer: heldAnswer() };   // a hold begun during the adoption's rename records nothing (w7e5c5694's should; the guard of the main road)
        rec = appeared; replaced = true; adopted = true;
      }
    }
    return { ok: true, rec, replaced, adopted, size, twin, file: adopted ? path.join(pagesDir, rec.id + ext) : fp };
  }

  /** Content upload publish (agent CLI / remote hosts, 2.366.0): the HTML
   *  arrives in the request — the source file may live on another machine.
   *  Upserts by srcKey; attributes the page to the publishing session.
   *  `srcPath` is optional and purely DESCRIPTIVE: a caller whose srcKey is a
   *  namespaced identity rather than `<host>:<path>` (the SendUserFile channel
   *  scopes its key by conversation, so two conversations naming the same file
   *  stay two pages) says what the source file actually was, instead of
   *  letting the prefix-strip below invent `<conv>:/abs/path`.
   *  → Promise<{ page } | { error }>. B-ddf3 (lane bl-vault, r4361): the page's content (up to 25 MB) is written, SYNCED and renamed
   *  through the thread pool — never on the hub's loop — before the page is recorded; a failed write or sync is a failed publish,
   *  said by name (nothing renamed, the temp removed, nothing recorded). ONE publish of a source at a time (`publishing`: a second
   *  waits for the first, as the synchronous form ordered them), so two publishes of one source never mint two pages. */
  const publishing = new Map();   // srcKey → the last publish of it in flight
  function inOrder(key, fn) {   // ONE publish of a source at a time, whichever road asks (the person's Publish and an agent's publish)
    const k = String(key || '').slice(0, 1024);
    const prev = publishing.get(k) || Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.then(() => null, () => null);
    publishing.set(k, tail);
    tail.then(() => { if (publishing.get(k) === tail) publishing.delete(k); });
    return run;
  }
  function publishContent(args = {}) { return inOrder(args && args.srcKey, () => publishContentNow(args)); }
  async function publishContentNow({ html, name, srcKey, srcPath = '', makePublic, sessionId = null, conversationId = null, req = null, mediaType = '' }) {
    if (hold.held()) return heldAnswer();
    const buf = Buffer.isBuffer(html) ? html : Buffer.from(String(html || ''), 'utf8');
    if (!buf.length) return { error: 'empty page body' };
    if (buf.length > MAX_BYTES) return { error: `page too large (${Math.round(buf.length / 1024 / 1024)}MB > ${MAX_BYTES / 1024 / 1024}MB)` };
    const key = String(srcKey || '').slice(0, 1024);
    if (!key) return { error: 'missing srcKey' };
    const mt = normalizeMediaType(mediaType);
    let rec = store.pages.find((p) => p.srcKey === key);
    let replaced = !!rec;
    const draft = rec || { id: mintId(), srcKey: key, srcPath: String(srcPath || '') || key.replace(/^[^:]*:/, ''), public: false, createdAt: Date.now() };
    const landed = await landPage({ key, rec, draft, ext: mt ? '.bin' : '.html', buf });
    if (!landed.ok) return landed.answer;
    rec = landed.rec; replaced = landed.replaced;
    const added = !rec, was = rec ? fieldsOf(rec, KEPT) : null;
    if (!rec) { rec = draft; store.pages.push(rec); }
    if (mt) rec.mediaType = mt; else delete rec.mediaType;
    rec.name = String(name || rec.name || path.basename(rec.srcPath || 'page', path.extname(rec.srcPath || ''))).slice(0, 120);
    if (makePublic !== undefined) rec.public = !!makePublic;
    rec.size = buf.length;
    rec.updatedAt = Date.now();
    if (sessionId) rec.sessionId = sessionId;
    if (conversationId) rec.conversationId = conversationId;
    { const failed = save(); if (failed) { if (added) store.pages.splice(store.pages.indexOf(rec), 1); else putFields(rec, was); await afterList(failed, added, landed); return listFailed(failed, added ? 'the page is not published' : landed.twin ? 'nothing was changed' : 'its listing is unchanged (its new content is already in place)'); } }   // r6600: memory put back FIRST, then the file it landed removed
    notify(pub(rec), { replaced });
    await afterList(null, added, landed);   // r6600: the other-kind twin goes only now, once the list landed
    if (!store.pages.some((p) => p.id === rec.id)) { await fs.promises.unlink(landed.file).catch(() => { }); return { error: 'the page was taken down while it was being published — not published' }; }   // a take-down during the twin's removal stays down: read AFTER the last await (r4675 / w7e5c5694's shoulds)
    return { page: { ...pub(rec, req), replaced } };
  }

  function setFlags(id, { makePublic, name, req }) {
    if (hold.held()) return heldAnswer();
    const rec = store.pages.find((p) => p.id === id);
    if (!rec) return { error: 'no such page' };
    const was = fieldsOf(rec, ['public', 'name', 'updatedAt']);
    if (makePublic !== undefined) rec.public = !!makePublic;
    if (name !== undefined) rec.name = String(name).slice(0, 120);
    rec.updatedAt = Date.now();
    { const failed = save(); if (failed) { putFields(rec, was); return listFailed(failed, 'its name and visibility are unchanged'); } }
    notify(pub(rec), { changed: 'flags' }); // visibility/name changes reach every client (multi-client law)
    return { page: pub(rec, req) };
  }

  function remove(id) {
    if (hold.held()) return heldAnswer();
    const i = store.pages.findIndex((p) => p.id === id);
    if (i < 0) return { error: 'no such page' };
    const [rec] = store.pages.splice(i, 1);
    const snap = { ...pub(rec), removed: true }, goneWas = store.gone.slice();
    store.gone.push({ id: rec.id, at: Date.now() });
    if (store.gone.length > GONE_MAX) store.gone.splice(0, store.gone.length - GONE_MAX);
    { const failed = save(); if (failed) { store.pages.splice(i, 0, rec); store.gone = goneWas; return listFailed(failed, 'the page is still published'); } }   // r6559 (4): its file goes only once the list landed
    try { fs.unlinkSync(path.join(pagesDir, rec.id + snapExt(rec))); } catch { }
    notify(snap, { removed: true }); // an unpublished page must leave every client's list
    return { ok: true };
  }

  const list = ({ sessionId, conversationId, req } = {}) => store.pages
    .filter((p) => (!sessionId && !conversationId) || (sessionId && p.sessionId === sessionId) || (conversationId && p.conversationId === conversationId))
    .map((p) => pub(p, req));
  // lane pages-chip-groups: one id's fate for the artifact registry's presented rows — {page} live, {gone} unpublished (B-f694), null never here
  const byId = (id, req) => { if (hold.held()) return { held: hold.words(), code: HELD_CODE }; const rec = store.pages.find((p) => p.id === id); if (rec) return { page: pub(rec, req) }; return store.gone.some((g) => g && g.id === id) ? { gone: true } : null; };   // held: the id's fate is UNKNOWN, never «never here»
  // by LOCAL path = srcKey 'local:<abs>' — a remote host's page for the same absolute path is a different page (review-caught: identical home layouts across hosts)
  const bySrcPath = (p, req) => { const key = 'local:' + path.resolve(String(p || '')); const rec = store.pages.find((r) => r.srcKey === key); return rec ? pub(rec, req) : null; };

  /** Gate + record lookup shared by the shell and the raw content. */
  function gate(req, res) {
    const id = String(req.params.id || '');
    if (!ID_RE.test(id)) { res.status(404).send('not found'); return null; }
    if (hold.held()) { res.setHeader('Retry-After', '120'); res.setHeader('Cache-Control', 'no-store'); res.status(503).type('text/plain').send(HELD_VISIT); return null; }   // held: never 404 / 410 for a link given out
    const rec = store.pages.find((p) => p.id === id);
    if (!rec && store.gone.some((g) => g.id === id)) { res.status(410).type('text/plain').send('This page was unpublished — whoever published it took it down, so this link no longer shows anything.'); return null; }
    if (!rec) { res.status(404).send('not found'); return null; }
    if (!rec.public && !requestAuthed(req)) {
      // browsers get the login form (mirrors auth.js), not a dead-end 401
      const wantsHtml = req.method === 'GET' && (req.headers.accept || '').includes('text/html');
      if (wantsHtml) res.redirect('/login');
      else res.status(401).send('this page requires a VibeSpace login (it is not public)');
      return null;
    }
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Cache-Control', rec.public ? 'no-cache' : 'no-store');
    return rec;
  }

  /** GET /p/:id — the SHELL (2.366.1). It carries NO user content: a
   *  full-viewport iframe of /p/:id/raw, where the published HTML runs
   *  sandboxed exactly as before.
   *
   *  WHY. Until 2.366.1 the published HTML WAS the top-level document, so the
   *  sandbox CSP gave that document an OPAQUE origin — and everything a
   *  browser ties to an origin broke in the user's face: the canvas editor's
   *  localStorage reads threw SecurityError on every boot, and extensions that
   *  postMessage into the page died on targetOrigin 'null' (owner: "打开后无法
   *  加载" — two different error storms, one cause). Framing keeps the
   *  isolation IDENTICAL (the content still runs under the same sandbox CSP,
   *  opaque origin, no cookies, no same-origin reach into /api) while the
   *  top-level document — the thing the browser and its extensions talk to —
   *  is our own trivial HTML on the real origin. NEVER add allow-same-origin
   *  to the iframe and never drop the CSP on the raw route: either hands the
   *  app origin to arbitrary user HTML. */
  function serve(req, res) {
    const rec = gate(req, res);
    if (!rec) return;
    // A NON-HTML snapshot has no scripts and therefore no reason for the
    // shell/iframe split (2.366.1) — the shell exists to give user HTML a real
    // origin to talk to. Serve the bytes, with the strictest headers.
    if (rec.mediaType) return serveBytes(rec, res);
    // GEO/STORAGE BRIDGE (B-74de, 2.369.7 — owner-directed via 生活方式助手's
    // verified spec, SharedContext/vibespace-pages-geo-bridge-spec.md): the
    // shell IS the privileged real origin the 2.366.1 split created — it can
    // hold geolocation + real localStorage and forward them over postMessage
    // WITHOUT touching the sandbox (the red line below stands: the iframe
    // never gains allow-same-origin, the raw route's CSP is untouched).
    // Script is nonce'd; the only interpolations are the ID_RE-validated id
    // and our own nonce — NO user content enters the shell. Protocol (frozen,
    // consumer pages already ship it): vibeBridge/vibeGeo/vibeStore; storage
    // keys namespaced vp_<pageId>_ so pages cannot read each other. Known
    // accepted trade-off (spec §安全): any published page may surface a
    // geolocation PROMPT on this origin — the browser still asks the user.
    const nonce = require('crypto').randomBytes(16).toString('base64');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'; base-uri 'none'; form-action 'none'");
    res.type('html');
    const title = escapeHtml(rec.name || 'Published page');
    const bridge = '<script nonce="' + nonce + '">(function(){\n'
      + "var f=document.querySelector('iframe'),watchId=null,PFX='vp_" + rec.id + "_';\n"
      // PRESENT (lane design-present): a design's link ending in #present opens presenting — the fragment never
      // reaches a server, so the shell hands exactly that one to its frame (nothing else of the address is passed)
      + "if(location.hash==='#present')f.src=f.getAttribute('src')+'#present';\n"
      + "function send(m){try{f.contentWindow.postMessage(m,'*')}catch(e){}}\n"
      + "function fix(p){send({vibeGeo:'pos',lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,heading:p.coords.heading,speed:p.coords.speed,ts:p.timestamp})}\n"
      + "function fail(e){send({vibeGeo:'err',code:(e&&e.code)||0,message:(e&&e.message)||''})}\n"
      + "addEventListener('message',function(e){\n"
      + "  if(e.source!==f.contentWindow||!e.data)return;\n"
      + "  var g=e.data.vibeGeo;\n"
      + "  if(g==='start'){\n"
      + "    if(!navigator.geolocation)return fail({code:2,message:'unsupported'});\n"
      + "    if(watchId!=null)return;\n"
      + "    navigator.geolocation.getCurrentPosition(fix,fail,{enableHighAccuracy:true,timeout:20000});\n"
      + "    watchId=navigator.geolocation.watchPosition(fix,fail,{enableHighAccuracy:true,maximumAge:15000,timeout:30000});\n"
      + "  }else if(g==='stop'){\n"
      + "    if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null}\n"
      + "  }\n"
      + "  var s=e.data.vibeStore;\n"
      + "  if(s==='set'){try{localStorage.setItem(PFX+String(e.data.k),String(e.data.v))}catch(err){}}\n"
      + "  else if(s==='del'){try{localStorage.removeItem(PFX+String(e.data.k))}catch(err){}}\n"
      + "});\n"
      + "f.addEventListener('load',function(){\n"
      + "  var data={};\n"
      + "  try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(PFX)===0)data[k.slice(PFX.length)]=localStorage.getItem(k)}}catch(e){}\n"
      + "  send({vibeBridge:'ready',geo:!!navigator.geolocation,store:data});\n"
      + "});\n"
      // vibeBlob (2.369.11): LARGE values ride IndexedDB, fetched ON DEMAND
      // ({vibeBlob:'get',k} → {vibeBlob:'val',k,v}) — never replayed whole
      // (map tile caches run 10-30MB; localStorage is ~5MB of strings).
      // Keys are namespaced <pageId>:<k> like vibeStore.
      + "var idb=null;function db(cb){if(idb)return cb(idb);try{var rq=indexedDB.open('vibespace-pages',1);rq.onupgradeneeded=function(){rq.result.createObjectStore('blobs')};rq.onsuccess=function(){idb=rq.result;cb(idb)};rq.onerror=function(){cb(null)}}catch(e){cb(null)}}\n"
      + "function blobOp(mode,fn){db(function(d){if(!d)return fn(null);try{fn(d.transaction('blobs',mode).objectStore('blobs'))}catch(e){fn(null)}})}\n"
      + "var BPFX='" + rec.id + ":';\n"
      + "addEventListener('message',function(e){\n"
      + "  if(e.source!==f.contentWindow||!e.data)return;\n"
      + "  var b=e.data.vibeBlob;if(!b)return;var k=String(e.data.k);\n"
      + "  if(b==='set'){var v=String(e.data.v);blobOp('readwrite',function(st){if(st)try{st.put(v,BPFX+k)}catch(err){}})}\n"
      + "  else if(b==='del'){blobOp('readwrite',function(st){if(st)try{st.delete(BPFX+k)}catch(err){}})}\n"
      + "  else if(b==='get'){blobOp('readonly',function(st){if(!st)return send({vibeBlob:'val',k:k,v:null});var rq=st.get(BPFX+k);rq.onsuccess=function(){send({vibeBlob:'val',k:k,v:rq.result==null?null:rq.result})};rq.onerror=function(){send({vibeBlob:'val',k:k,v:null})}})}\n"
      + "});\n"
      // OFFLINE (2.369.11): the scope-limited service worker (/p/ only) lets
      // the shell + raw pair open with no signal; a subtle 6s badge reports
      // the cached copy's age once one exists
      + "if('serviceWorker' in navigator){try{navigator.serviceWorker.register('/p/sw.js').catch(function(){})}catch(e){}}\n"
      + "if(window.caches){caches.open('vibespace-pages-v1').then(function(c){return c.match(location.pathname)}).then(function(hit){\n"
      + "  if(!hit)return;var d=hit.headers.get('date');var el=document.createElement('div');\n"
      + "  el.style.cssText='position:fixed;top:4px;right:6px;z-index:9;font:10px system-ui;color:#8a8a86;background:rgba(250,249,245,.85);padding:1px 6px;border-radius:6px;pointer-events:none';\n"
      + "  el.textContent='\u2713 offline ready'+(d?' \u00b7 '+new Date(d).toLocaleString():'');document.body.appendChild(el);setTimeout(function(){el.remove()},6000);\n"
      + "}).catch(function(){})}\n"
      + '})()</scr' + 'ipt>';
    res.send('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + title + '</title>'
      + '<style>html,body{margin:0;height:100%;background:#faf9f5}iframe{border:0;display:block;width:100%;height:100%}</style></head>'
      + '<body><iframe src="/p/' + rec.id + '/raw" sandbox="allow-scripts allow-popups allow-downloads allow-modals allow-forms allow-popups-to-escape-sandbox" allow="clipboard-write; fullscreen" title="' + title + '"></iframe>' + bridge + '</body></html>');
  }

  /** GET /p/:id/raw — the published HTML itself: sandbox CSP (opaque origin)
   *  + the storage shim. Directly reachable on purpose — the protection is
   *  the header, not the framing. */
  /** The bytes of a non-HTML snapshot. nosniff + a script-less sandbox CSP +
   *  an explicit disposition; the type is the ALLOWLISTED one recorded at
   *  publish time, never anything derived from the request. */
  function serveBytes(rec, res) {
    const fp = path.join(pagesDir, rec.id + '.bin');
    let st;
    try { st = fs.statSync(fp); } catch { return res.status(410).send('file content missing \u2014 send it again'); }
    const info = MEDIA_TYPES.get(rec.mediaType) || { inline: false };
    res.setHeader('Content-Security-Policy', NON_HTML_CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', rec.mediaType);
    res.setHeader('Content-Length', String(st.size));
    res.setHeader('Content-Disposition', `${info.inline ? 'inline' : 'attachment'}; filename="${dispositionName(rec.name)}"`);
    fileReader(fp, res).pipe(res);   // 主开发 r9801 (4): a public page whose file went between its stat and its open ends its answer, never the hub
  }

  function serveRaw(req, res) {
    const rec = gate(req, res);
    if (!rec) return;
    if (rec.mediaType) return serveBytes(rec, res);
    const fp = path.join(pagesDir, rec.id + '.html');
    let st;
    try { st = fs.statSync(fp); } catch { return res.status(410).send('page content missing — republish it'); }
    res.setHeader('Content-Security-Policy', CSP);
    res.type('html');
    const key = rec.id + ':' + st.mtimeMs + ':' + st.size;
    if (shimCache.key !== key) {
      try { shimCache = { key, buf: injectShim(fs.readFileSync(fp)) }; }
      catch (e) { log('[pages] shim injection failed:', e.message); return res.sendFile(fp); }
    }
    res.send(shimCache.buf);
  }

  /** All routes in one place — /p/:id (self-gated, middleware-exempt) plus
   *  the cookie-authed /api/pages management family. */

// OFFLINE SERVICE WORKER (2.369.11, owner traveling through no-signal areas —
// 生活方式助手's request). Served at /p/sw.js so its DEFAULT scope is exactly
// /p/ — it can never intercept the app, /api or /ws. Strategy: NETWORK-FIRST
// with a 4s race falling back to cache (safer than cache-first: online keeps
// auth enforced and content fresh; offline/weak-signal serves the last good
// copy). Successful page responses are cached; the iframe's /raw navigation
// is intercepted too (interception happens at the network layer — the
// sandboxed DOCUMENT is merely not controlled, which is fine: pages are
// self-contained).
const PAGES_SW = `'use strict';
const CACHE = 'vibespace-pages-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !/^\\/p\\/pg[a-z0-9]{10}(\\/raw)?$/.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const net = fetch(e.request);
      const timed = await Promise.race([net, new Promise((res) => setTimeout(() => res(null), 4000))]);
      if (timed && timed.ok) { try { await cache.put(e.request, timed.clone()); } catch (err) {} return timed; }
      if (timed && !timed.ok) { const hit0 = await cache.match(e.request); return hit0 || timed; }
      // timeout: fall to cache but keep filling it when the slow response lands
      net.then((r) => { if (r && r.ok) cache.put(e.request, r.clone()).catch(() => {}); }).catch(() => {});
      const hit = await cache.match(e.request);
      if (hit) return hit;
      return await net;
    } catch (err) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      throw err;
    }
  })());
});
`;
  function registerRoutes(app) {
    // sw.js FIRST — ':id' is ID_RE-gated so 'sw.js' would 404 through it,
    // but explicit order keeps intent obvious. No auth: the script is
    // generic code with zero user content (the pages it serves stay gated).
    app.get('/p/sw.js', (req, res) => { res.type('application/javascript'); res.setHeader('Cache-Control', 'no-cache'); res.send(PAGES_SW); });
    app.get('/p/:id', serve);
    app.get('/p/:id/raw', serveRaw);
    const heldOf = () => (hold.held() ? { unread: hold.words(), code: HELD_CODE } : {});   // held: a list read as «none» says so
    app.get('/api/pages', (req, res) => (res.json({ pages: list({ sessionId: req.query.sessionId ? require('./window-standing.js').current().scopeOf(String(req.query.sessionId)) : undefined, conversationId: req.query.conversationId ? String(req.query.conversationId) : undefined, req }), ...heldOf() })));
    app.get('/api/pages/by-path', (req, res) => res.json({ page: bySrcPath(String(req.query.path || ''), req), ...heldOf() }));
    app.post('/api/pages/publish', async (req, res) => {   // B-ddf3 (r5680): the Publish lands off the hub's loop, in its source's order
      if (isAgentBearer(req)) return res.status(403).json({ error: 'publishing a file from the Pages dialog is the user\'s act — an agent token cannot; publish with `vibespace-page publish <file>` (it asks the user)', code: 'agent_forbidden' });
      const b = req.body || {};
      let r;
      try { r = await publish({ srcPath: b.path, name: b.name, makePublic: b.public, req }); } catch (e) { return res.status(500).json({ error: `the page was not published: ${(e && e.message) || 'an error'} — nothing was replaced`, code: 'publish_failed' }); }   // r5760 (the round's should): an async route answers by name, never hangs
      if (r.error) return res.status(r.status || 400).json(r);   // r6600: a held list 503, a failed list write 500, else a bad request
      res.json(r);
    });
    app.post('/api/pages/:id', (req, res) => {
      if (isAgentBearer(req)) return res.status(403).json({ error: PAGE_LIST_IS_USERS, code: 'agent_forbidden' });
      const b = req.body || {};
      const r = setFlags(String(req.params.id), { makePublic: b.public, name: b.name, req });
      if (r.error) return res.status(r.status || 404).json(r);   // r6600: a held list 503, a failed list write 500 — never «no such page»
      res.json(r);
    });
    app.delete('/api/pages/:id', (req, res) => {
      if (isAgentBearer(req)) return res.status(403).json({ error: PAGE_LIST_IS_USERS, code: 'agent_forbidden' });
      const r = remove(String(req.params.id));
      if (r.error) return res.status(r.status || 404).json(r);   // r6600: a held list 503, a failed list write 500 — never «no such page»
      res.json(r);
    });
  }

  // B-3dc8 U1 (r6400 item 12): the instance's OWN address record — the base a link handed to an agent is built on (never a Host)
  const publicBase = () => String(publicUrl() || '').replace(/\/+$/, '');
  return { publish, publishContent, setFlags, remove, list, byId, bySrcPath, serve, serveRaw, urlFor, originOf, publicBase, registerRoutes, STORAGE_SHIM, injectShim, heldWords: () => hold.words(), heldFacts: () => hold.held(), _hold: hold };
}

module.exports = { create, injectShim, COMPAT_PRELUDE, STORAGE_SHIM, CSP }; // CSP: the design preview's header too (lane design-ask)
