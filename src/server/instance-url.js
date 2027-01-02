'use strict';
// THIS INSTANCE'S OWN PUBLIC ADDRESS — one resolver, one publisher (2.367.0,
// owner request: "端口映射的地方加入一个把整个vibespace映射一个frp url的地方吧,
// 映射之后所有需要'本机url'的地方就默认使用那个url, 但不要覆盖原来的设置").
//
// TWO JOBS, deliberately in one module:
//
// 1. RESOLVE. Several places need "the URL a machine OUTSIDE this box uses to
//    reach this VibeSpace": reverse mounts (machine-mounts), remote agent
//    installs (mounts-plugins-wiring), the agentd auto-graduation gate, and
//    published-page share links. They each read `agentd.publicUrl` inline.
//    `url()` is now the single reader, and it LAYERS the frp mapping over the
//    setting instead of writing to it: publish → everything uses the relay
//    URL; unpublish → everything falls straight back to whatever the setting
//    said, because the setting was never touched (the owner's explicit
//    requirement, and the reason this is an override and not a "save").
//
// 2. PUBLISH. `plugins.frpPublish('vibespace-instance', PORT, …)` already
//    existed — but as an INVISIBLE side effect of installing a remote agent
//    over the relay, with no record and no UI. Two callers publishing the same
//    frp proxy name would fight over one relay proxy, so this module is the
//    ONLY publisher of it; the agent-install path calls ensurePublished().
//
// EXPLICIT vs AUTO is load-bearing. A user pressing "Publish" in the Ports
// panel sets `desired` and THAT url outranks the setting. An agent install
// publishing the instance so a remote box can dial home is `auto`: recorded
// and shown, but it does NOT silently become the instance's public address —
// a side effect must not repoint everyone's share links.
//
// SAFETY: publishing puts the whole app on the public internet, so it is
// REFUSED while auth is disabled — an unauthenticated VibeSpace reachable from
// anywhere is remote code execution as the owner, not a convenience. The
// refusal names the fix (turn on a password / SSO first).
const fs = require('fs');
const path = require('path');
const HOLD = require('../store-read-hold.js');   // r3009 (B-f276 family): instance-url.json under THE STORE-READ LAW
const SR = require('../store-read.js');
const { isTold, provenNext } = require('../own-names.js');

const PROXY_NAME = 'vibespace-instance';
const SUB_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;
// NO SIGN-IN, NO PUBLIC ADDRESS (主开发 r19339). The question stands where every publish meets (doPublish), and before an address that stands is handed to a machine that pairs (ensurePublished): that road
// never asked it, and a start published again what a hub without a password still had. An address that stands already is no new one: it is not taken down, a machine may be paired by it, and what is open is said; only the road that would publish it refuses. A sign-in is not taken away while the address stands (src/auth.js asks `standing`). Where it went away all the same (its file,
// the environment), the start publishes nothing, the row says so (`open`) and one For-you item; only a person's Unmap takes the address down: a paired machine may dial in by it
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs)
const noSignIn = () => Object.assign(new Error('this VibeSpace is not published without a password or single sign-on (an access code alone is not enough) — set one in Settings first'), { code: 'publish_no_sign_in', status: 409 });
const INBOX_KEY = 'instance-url', OPEN_ITEM = 'public-address-no-sign-in', CODE_ITEM = 'public-address-code-alone';
const OPEN_WORDS = Object.freeze({ text: i18nKey('This VibeSpace keeps a public address, but no sign-in is on.'), detail: i18nKey('While the address is up, whoever knows it gets in. VibeSpace does not publish it again before a sign-in is on; an address that is up stays up, for a paired machine may reach VibeSpace by it. Set a password (⚙ → System → “Set password…”), or unmap or unpublish the address under Ports.') });
/** …and where a browser is asked for an access code, which is less than a sign-in: any program on this computer can read it (src/first-open.js) */
const CODE_WORDS = Object.freeze({ text: i18nKey('This VibeSpace has a public address, but no password is set.'), detail: i18nKey('No password is set: anyone who has the access code can open VibeSpace at this public address. VibeSpace does not publish the address again until a password is set. Set a password (⚙ → System → “Set password…”), or unpublish the address under Ports.') });
const OWED_WAIT_MS = 20000;   // r5486: a press waits at most this long for a retry already out at the relay (the forwards' own relay bound), then asks itself
const PROVEN_LASTS_MS = 30 * 86400000, PROVEN_RENEW_MS = 86400000;   // row B-e978: the name that proved itself
const OWED_PACE_MS = 5 * 60000;   // B-73c4 (r5334): a refused removal of this VibeSpace's address is asked again on this pace

// B-574d «mounts-and-forwards» (主开发 r4751, lane nl-mounts): a SYNCED replace through the tree's one door (src/fd-close.js
// renameSynced) — written on a person's Publish / Unpublish, the publish's own rare event, or a page opened by a name that proves itself
// (nameProven: a new one, then once a day at most), never at a cadence; a failed sync or close
// is a failed write thrown to save (said there; the temp removed, the old file stands); only a file system with no sync at all lands,
// said once a run
let noSyncSaid = false;
function writeJsonAtomic(file, obj) {
  require('../fd-close.js').renameSynced(file + '.tmp', file, JSON.stringify(obj, null, 2), { where: 'instance-url.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[instance-url] ${w}`); } } });
}

function create({ dataDir, plugins, port, serverSetting, httpsUrl = () => null, httpsNames = () => [], authEnabled = () => true, asksCode = () => false, signInUnread = () => false, portAtRelay = () => false, portNames = () => [], portUrls = () => [], todos = () => null, broadcast = () => { }, log = () => { }, owedPaceMs = OWED_PACE_MS, owedWaitMs = OWED_WAIT_MS, now = () => Date.now() }) {
  const file = path.join(dataDir, 'instance-url.json');
  let state = { desired: false, auto: false, sub: null, url: null, proto: null, at: null, error: null };
  // r3009 (B-f276 family, lane bl-machines-a): THE STORE-READ LAW (src/store-read-hold.js). The release read ANY failure as «not
  // published», and the next write — a Publish or Unpublish, an agent install's ensurePublished (which MINTS an address), a failed
  // restore — wrote over the file: the person's «Publish this VibeSpace» and its subdomain gone. HELD: the status says why, Publish
  // and Unpublish are refused by name, ensurePublished mints nothing, nothing is written over the file, the boot's restore waits and
  // runs at the lift; nothing removes by its silence (the relay's proxy is unpublished only by a person's Unpublish); it is read again
  // off the loop; torn bytes are kept aside once per content, then it starts as not published
  let restoreAsked = null, tornCopy = null, lost = false, leftUnread = false;   // lost: the file was damaged, so whether an address stands is not known until the relay has answered a publish or a removal once
  const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const hold = HOLD.create({
    file, valid: SHAPE, code: 'instance_url_unread', aside: (mark) => file + '.corrupt-' + mark,
    words: (h) => `instance-url.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. The published address is not lost: nothing is written over it, and Publish and Unpublish wait until it reads.`,
    log: (m) => log('[instance-url] ' + m),
    onLift: (v, f) => { const proven = state.proven; Object.assign(state, v || {}); provenSaved = null; if (proven && !provenNow()) state.proven = proven;   /* the one in the file stood first */ tornCopy = (f && f.setAside) || null; lost = !!tornCopy; if (leftUnread && state.url && !state.unpublishOwed) { state.waits = true; save(); } emit(); if (restoreAsked) { const o = restoreAsked; restoreAsked = null; restore(o); } },   // r3104: torn bytes — the copy's base name kept for the panel
  });
  { let read; try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; } const a = SR.storeAnswer(read, { valid: SHAPE }); if (hold.start(a) === 'data') Object.assign(state, a.value || {}); }
  let healTimer = null, nextTry = null;   // nextTry: the running restore cycle's next attempt (null = no cycle)

  const save = () => { if (!hold.writable('a publish change')) return false; try { writeJsonAtomic(file, state); return true; } catch (e) { log('[instance-url] persist failed: ' + e.message); return false; } };   // r3009: held ⇒ nothing written over the file
  const settingUrl = () => { try { return String(serverSetting('agentd.publicUrl') || '').trim() || null; } catch { return null; } };
  const envUrl = () => String(process.env.VIBESPACE_PUBLIC_URL || '').trim() || null;
  // the relay's state through the manager's relay door (whichever plugin DECLARES 'relay' — src/plugins.js relayStatus). A read
  // that FAILED is named, never read as «not configured» (lane fleet-instance-publish: from 2.369.214 every read was
  // status(undefined) — a `providerId` the object server.js hands this module never had — and the catch said «not configured»)
  const frp = () => { if (!plugins) return null; try { return plugins.relayStatus(); } catch (e) { return { readError: String((e && e.message) || e) }; } };

  /** is this VibeSpace's address left out of the relay client that runs (leaveOut), for want of a sign-in? Down until one is on; still the person's to unmap */
  const leftOutNow = () => !!state.url && !!state.waits && (signInUnread() || !authEnabled());
  /** The effective address + WHERE it came from. An `auto` publish is visible
   *  but never outranks the configured setting (see the header). */
  function effective() {
    const up = !!state.url && !leftOutNow();   // r19363: an address the relay client's start left out leads nowhere
    if (up && state.desired) return { url: state.url.replace(/\/+$/, ''), source: 'frp' };
    const s = settingUrl();
    if (s) return { url: s.replace(/\/+$/, ''), source: 'setting' };
    const e = envUrl();
    if (e) return { url: e.replace(/\/+$/, ''), source: 'env' };
    // lane https-tailscale: the hub's own https address (src/server/tls.js) while its certificate is live — after
    // everything the operator declared, before an auto publish; the auto-graduation gate does not count it (server.js)
    const h = (() => { try { return httpsUrl() || null; } catch { return null; } })();
    if (h) return { url: h.replace(/\/+$/, ''), source: 'https' };
    if (up) return { url: state.url.replace(/\/+$/, ''), source: 'frp-auto' };
    return { url: null, source: null };
  }
  const url = () => effective().url;
  let publishing = 0, waitsSignIn = false, waitSaid = false;   // a publish out at the relay · a start that did not publish for want of a sign-in, and whether the journal has it
  /** VibeSpace's own port as a row of Ports (src/port-forward.js publishesHub): true · 'owed' · false · null, nobody can say */
  const portRow = () => { try { return portAtRelay(); } catch { return null; } };
  const relayThere = () => { const f = plugins ? frp() || {} : {}; return !!(f.configured || f.vaultLocked || f.readError || f.running || f.heldElsewhere); };   // without a relay there is no address (a client that still runs is one)
  /** has this VibeSpace a public address at the relay, as far as this hub knows: true (it stands, or a publish is out; or its own port has one) · 'owed', the relay has not confirmed its removal · false · null, nobody can say (a file is held, or was damaged and so says nothing) */
  const standing = () => { const p = portRow(); if (publishing > 0 || p === true || (state.url && !state.unpublishOwed)) return true; return state.url || p === 'owed' ? 'owed' : hold.held() || ((p === null || lost) && relayThere()) ? null : false; };
  /** no sign-in is on, and that is known: a start may still be asking for it (`signInUnread`), and the hub is closed until then */
  const noSignInOn = () => !signInUnread() && !authEnabled();
  const open = () => !!state.url && noSignInOn() && (asksCode() ? 'code' : true);   // 'code': whoever comes by it is asked for the access code
  /** THE NAME THAT PROVED ITSELF (row B-e978, src/own-names.js provenBy: a page was opened by it over https): { name, host? (what the proxy in front writes there, where it is another), alone? (that Host was opened by itself too), at: when the name last was }. ONE AT A TIME, and the first stands until thirty days went by without
   *  such an opening: https says that the name is no website's trick, not whose it is, and a front that many share (a content network, a proxy that asks for a certificate for whatever name) may hand on a name that
   *  somebody else put there. Whoever comes later by another name, or by the same one with another Host, takes nothing from the one that stands (provenNext); that person tells it (agentd.publicUrl). A SIGNED-IN
   *  opening is certain, and takes its place. A NAME THAT IS TOLD BY NOW NEEDS NO PLACE and gives it back (a pair, when its Host is told too). The file is written when the name is new (at most once a minute), and once a day after, at an opening (a write here is synced) → does the name pass now? null: not taken, and no other stands there: a relay is set up, and which address it gave this VibeSpace nobody can say now (a file is
   *  held, or was damaged), so a name that nobody signed in by could be that very one */
  const told = () => { let own = []; try { own = [httpsUrl(), ...(httpsNames() || [])]; } catch { } return [settingUrl(), envUrl(), ...own].filter(Boolean); };
  const provenNow = () => { const p = state.proven; return p && typeof p.name === 'string' && (p.host == null || typeof p.host === 'string') && typeof p.at === 'number' && now() - p.at >= 0 && now() - p.at < PROVEN_LASTS_MS && !isTold(p, { set: told() }) ? p : null; };
  let provenSaved = null, provenOwed = false;   // when the file last took it · a new one that it has not taken yet
  function nameProven(e, { signedIn = false } = {}) {
    if (!signedIn && (hold.held() || lost || portRow() === null) && relayThere()) return null;
    const p = provenNow(); if (provenSaved === null) provenSaved = p ? p.at : 0;
    const next = provenNext(p, e, signedIn); if (!next) return false;
    const fresh = next !== p, since = now() - provenSaved, covered = !!p && next.host === e.name && next.name !== e.name;   // that Host alone: it passes, and the thirty days of the name beside it are that name's own
    if (covered && !fresh) return true;
    state.proven = { ...next, at: covered ? p.at : now() };
    provenOwed = provenOwed || fresh;
    if (since < 0 || since >= (provenOwed ? 60000 : PROVEN_RENEW_MS)) { provenSaved = now(); provenOwed = save() !== true; }
    if (fresh) log(`[instance-url] a page of this VibeSpace was opened over https by a name of its own${signedIn ? ', signed in' : ', and no sign-in is on'}: that name passes from now on (the first alone, for thirty days from the last such opening)`);
    return true;
  }
  /** the addresses this VibeSpace was told it has, and the ones made at the relay, which nobody gets in by without a sign-in (src/own-names.js; asked by src/auth.js while none is on) */
  const ownNames = () => { let p = []; try { p = portUrls() || []; } catch { } return { set: told(), proven: provenNow(), never: [state.url, ...p].filter(Boolean) }; };
  /** asked by the relay client's own start (src/plugins/frp.js `leaveOut`): it serves every file of its folder again, so a machine that was started anew brought the address up with no publish at all. While no
   *  sign-in is on, or not known yet: what it leaves out, this VibeSpace's port and the names that stand for it; else null. `waits`, kept in the file: the address comes back with the sign-in (restore) */
  function leaveOut() {
    if (authEnabled() && !signInUnread()) return null;
    if (state.url && !state.unpublishOwed && !state.waits) { state.waits = true; save(); emit(); }   // (one the person took down does not come back)
    if (hold.held()) leftUnread = true;   // its file is not read yet: judged at the lift
    let names = []; try { names = portNames() || []; } catch { }
    return { port: Number(port), names: [PROXY_NAME, ...names] };
  }
  // THE OPERATOR'S ADDRESS (B-f55a): the effective address only when the operator declared it — an explicit Publish (frp),
  // agentd.publicUrl, VIBESPACE_PUBLIC_URL — else null. The hub's own https address and an automatic relay publish
  // (frp-auto, a side effect: see the header) never are. Auto-graduation dials machines back to THIS (server.js), so a
  // side effect never moves a machine onto the public relay.
  const OPERATOR_SOURCES = new Set(['frp', 'setting', 'env']);
  const operatorUrl = () => { const e = effective(); return OPERATOR_SOURCES.has(e.source) ? e.url : null; };

  function status() {
    const f = frp() || {};
    const eff = effective();
    return {
      frpConfigured: !!f.configured, frpMissing: f.missing || [], frpVaultLocked: !!f.vaultLocked, frpReadError: f.readError || null, subDomainHost: f.subDomainHost || null,
      authEnabled: !!authEnabled(),
      open: open(),   // published, and no sign-in is on (r19339)
      leftOut: leftOutNow(),   // …and down now: the relay client was started without it (r19363)
      published: !!state.url, desired: !!state.desired, auto: !!state.auto,
      url: state.url || null, sub: state.sub || f.selfDialSub || null, at: state.at || null, error: state.error || null,
      settingUrl: settingUrl(), envUrl: envUrl(),
      effectiveUrl: eff.url, source: eff.source, httpsUrl: (() => { try { return httpsUrl() || null; } catch { return null; } })(),
      held: hold.words(),   // r3009: instance-url.json held (unread, never «not published») — the words a person reads
      torn: tornCopy,   // r3104: torn bytes lifted as «not published» — where they are kept (base name); never «restore it»
    };
  }

  // In-process listeners (2.369.30): the plugin loader regenerates its agent-
  // tool shims when the effective address changes — they bake the URL as the
  // call-back fallback. Fired on every emit (publish/unpublish/restore/error).
  const listeners = new Set();
  const onChange = (fn) => { if (typeof fn === 'function') listeners.add(fn); return () => listeners.delete(fn); };
  /** ONE For-you item while it is open: filed once (never again once the person closed it), closed by itself when a sign-in is on or the address is down. For you held unread: asked again when it reads */
  let noteWaits = false;
  function noteOpen() {
    if (hold.held() || signInUnread() || (lost && !state.url)) return;   // unread or damaged is not «not published», nor unread «signed in»: asked again when it is read (emit, signInMoved)
    const at = portRow(); if (at === null && !state.url) return;
    let store = null; try { store = todos(); } catch { }
    if (!store || typeof store.idsWhere !== 'function') return;
    let unread = true; try { unread = typeof store.isHeldUnread === 'function' && !!store.isHeldUnread(); } catch { }
    if (unread) { if (!noteWaits && typeof store.whenRead === 'function') { noteWaits = true; try { store.whenRead(() => { noteWaits = false; noteOpen(); }, 'the notice on a public address without a sign-in'); } catch { noteWaits = false; } } return; }
    try {
      const told = (state.url || at) && noSignInOn() ? (asksCode() ? CODE_ITEM : OPEN_ITEM) : null;
      for (const [itemKey, W] of [[OPEN_ITEM, OPEN_WORDS], [CODE_ITEM, CODE_WORDS]]) {
        const up = new Set(), there = store.idsWhere((i) => i.sessionKey === INBOX_KEY && i.itemKey === itemKey && (i.status === 'open' ? !!up.add(i.id) : i.resolvedBy === 'user' && !i.endedBy)) || [];
        if (told !== itemKey) { for (const id of there) { try { if (up.has(id)) store.setStatus(id, 'done', 'system'); else store.markEnded(id, 'system'); } catch (e) { log(`[instance-url] the For-you notice on a public address without a sign-in was not closed (${(e && e.code) || 'an error'})`); } } continue; }   // one the person closed stays theirs: only its episode ends (B-ca30)
        if (!there.length) store.add(INBOX_KEY, { origin: 'server', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'This VibeSpace', itemKey, text: W.text, detail: W.detail, i18n: { text: { key: W.text }, detail: [{ key: W.detail }], source: { key: i18nKey('This VibeSpace') } } });
      }
    } catch (e) { log(`[instance-url] the For-you notice on a public address without a sign-in was not written (${(e && e.code) || 'an error'})`); }
  }
  const emit = () => {
    noteOpen();
    try { broadcast({ type: 'instance-url', status: status() }); } catch { }
    for (const fn of listeners) { try { fn(status()); } catch (e) { log('[instance-url] listener failed: ' + e.message); } }
  };

  /** Publish this VibeSpace's own port through the frp relay. THE ONE PLACE every road comes through, so the one that asks for a sign-in (r19339). */
  async function doPublish({ sub } = {}) {
    if (!authEnabled()) throw noSignIn();
    if (!plugins) throw new Error('public URLs are not available on this instance');
    const f = frp() || {};
    if (f.readError) throw new Error(`the relay's state could not be read (${f.readError})`);
    // a LOCKED vault holding the relay's only key goes on to the plugin: its refusal names the lock (and the vault notes it)
    if (!f.configured && !f.vaultLocked) throw new Error(`the frp relay is not configured on this instance${(f.missing || []).length ? ' (missing: ' + f.missing.join(', ') + ')' : ''}`);
    if (sub !== undefined && sub !== null && String(sub).length) {
      if (!SUB_RE.test(String(sub))) throw new Error('subdomain must be lowercase letters/digits/hyphens');
      state.sub = String(sub);
    }
    const preferSub = state.sub || f.selfDialSub || '';
    // our own server speaks plaintext http locally; the relay terminates TLS
    if (owedTimer) { clearTimeout(owedTimer); owedTimer = null; }   // r5334: wanted again — no retry asked from now; one already OUT is waited for first
    if (owedOut && (await within(owedOut)).late) throw Object.assign(new Error(stillOutWords().replace('try again then', 'publish again then')), { code: 'relay_removal_out' });   // r5486: never a new file under a removal still out
    let r = null; publishing++; try { r = await plugins.frpPublish(PROXY_NAME, Number(port), { preferSub, proto: 'http' }); } finally { publishing--; }
    if (!r || !r.url) throw new Error('the relay did not return a URL');
    state.url = r.url; state.proto = r.proto || 'http'; state.at = Date.now(); state.error = null;
    delete state.unpublishOwed;   // r5334: the address is wanted again — its file written over: no removal owed
    delete state.waits; lost = false;
    if (r.subdomain) { state.sub = r.subdomain; try { plugins.setSelfDialSub?.(r.subdomain); } catch { } }
    save();
    return state.url;
  }

  /** The user pressed Publish: this address now speaks for the instance. */
  async function publish({ sub } = {}) {
    hold.refuse('publishing this VibeSpace');   // r3009: held — refused by name, nothing written
    const u = await doPublish({ sub });
    state.desired = true; state.auto = false;
    save(); emit();
    return { url: u, status: status() };
  }

  /** Publish only because something needs a dial-back address (agent install).
   *  Records + shows it, but stays `auto` so it cannot repoint share links. */
  async function ensurePublished() {
    hold.refuse('publishing this VibeSpace for a machine');   // r3174: held — a NAMED refusal (the release's null became the text «null» at the pairing road: a device minted with a dial address of «null»)
    if (!authEnabled()) throw noSignIn();   // r19339: nor is one that stands handed out
    if (state.url && !state.unpublishOwed && !state.waits) return state.url;   // r5334: an address whose removal is owed is never handed out: published anew
    const u = await doPublish({});
    if (!state.desired) state.auto = true;
    save(); emit();
    return u;
  }

  async function unpublish() {
    hold.refuse('unpublishing this VibeSpace');   // r3009: held — refused by name, the relay's proxy left as it is
    // r5486 (own read): a removal ALREADY OUT at the relay is waited for at most owedWaitMs; past it the press is ANSWERED BY NAME — never a
    // second ask beside it (one out), never held without end; that removal's answer is applied when it comes
    if (owedOut && (await within(owedOut)).late) return { status: status(), error: stillOutWords(), code: 'relay_removal_out' };
    delete state.waits;
    if (!plugins) { state.url = null; state.proto = null; state.desired = false; state.auto = false; state.at = null; state.error = null; delete state.unpublishOwed; save(); emit(); return { status: status() }; }
    // B-73c4 (law 1, no silent failure): until the relay CONFIRMS, this VibeSpace's public address is still up — kept and said on its row
    // (its error), never cleared; owed in memory until the answer, written once the answer says what it is
    state.desired = false; state.auto = false;
    state.unpublishOwed = { code: 'relay_unpublish_pending', since: (state.unpublishOwed && state.unpublishOwed.since) || Date.now() };
    const a = await within(askRelay());
    if (a.late) {   // the press's own ask past its bound: still OUT (its answer applied when it comes) — the address said as still up
      state.unpublishOwed = { code: 'relay_unanswered', since: state.unpublishOwed.since }; state.error = stillUp({ code: 'relay_unanswered' }); save(); emit();
      return { status: status(), error: state.error, code: 'relay_unanswered' };
    }
    if (a.e) return { status: status(), error: state.error, code: (state.unpublishOwed && state.unpublishOwed.code) || 'relay_unpublish_failed' };
    return { status: status() };
  }
  const stillUp = (e) => `its public address is still up — the relay did not confirm its removal (${(e && e.code) || (e && e.message) || 'an error'})`;
  /** B-73c4 (r5334, law 3): a REFUSED unpublish is RETRIED — at a start (restore, once the file reads) and on a 5-minute pace — one ask out
   *  at a time, off the loop (the relay's async verb). Confirmed ⇒ cleared as by Unpublish; refused ⇒ kept, said on its row, asked again
   *  on the pace; a Publish meanwhile wants the address again (no removal owed) */
  let owedTimer = null, owedOut = null, stopped = false;   // owedOut: the ask out at the relay (a publish waits for it)
  // r5486 (own read): ONE DOOR for every ask of the relay to remove this address — a press's, the pace's, a start's: ONE ask out at a time
  // (owedOut), its answer APPLIED when it comes however late (confirmed ⇒ cleared as by Unpublish; refused ⇒ owed and said — written
  // only when its code or words change, r5421), the pace re-armed after it. A PRESS never waits past owedWaitMs: the relay's removal is
  // an async unlink plus a reload bounded at 6 s, and an unlink on a hung home folder has no bound of its own
  const within = (p) => { let t = null; return Promise.race([Promise.resolve(p).then((v) => v || {}, (e) => ({ e })), new Promise((r) => { t = setTimeout(() => r({ late: true }), owedWaitMs); if (t.unref) t.unref(); })]).finally(() => { if (t) clearTimeout(t); }); };
  const stillOutWords = () => `a removal of its public address is still out at the relay and has not answered in ${Math.round(owedWaitMs / 1000)} s — its answer is applied when it comes; try again then`;
  function applyAnswer(e) {
    if (!state.unpublishOwed || state.desired) return;   // wanted again meanwhile (a Publish): nothing is owed
    if (!e) { state.url = null; state.proto = null; state.at = null; state.error = null; delete state.unpublishOwed; delete state.waits; lost = false; log('[instance-url] its public address is down now (the relay confirmed its removal)'); save(); emit(); return; }
    const code = (e && e.code) || 'relay_unpublish_failed', words = stillUp(e);
    if (code !== state.unpublishOwed.code || words !== state.error) { state.unpublishOwed = { code, since: state.unpublishOwed.since }; state.error = words; save(); emit(); }
  }
  let owedAsk = null;   // the ask itself while it is out (its answer), returned to anyone who asks meanwhile
  function askRelay() {
    if (owedOut) return owedAsk;   // r5515: an ask already OUT is RETURNED, never joined by a second (a paced timer armed before a press, firing during its ask)
    let done; owedOut = new Promise((r) => { done = r; });
    return (owedAsk = Promise.resolve().then(() => plugins.frpUnpublish(PROXY_NAME))
      .then(() => { applyAnswer(null); return { ok: true }; }, (e) => { log('[instance-url] unpublish: ' + ((e && e.message) || e)); applyAnswer(e); return { e }; })
      .finally(() => { owedOut = null; owedAsk = null; done(); retryOwed(); }));
  }
  function retryOwed(delayMs = owedPaceMs) {
    if (stopped || owedTimer || owedOut || !state.unpublishOwed || state.desired || !plugins) return;
    owedTimer = setTimeout(() => {
      owedTimer = null;
      if (!state.unpublishOwed || state.desired) return;
      if (hold.held()) { retryOwed(); return; }
      askRelay();   // its answer applied, the pace re-armed by the door
    }, delayMs);
    if (owedTimer.unref) owedTimer.unref();
  }
  function restore({ retries = 6, delayMs = 20000, firstMs = 3000, ifFailed = false } = {}) {
    if (hold.held()) { restoreAsked = restoreAsked && !restoreAsked.ifFailed ? restoreAsked : { retries, delayMs, firstMs, ifFailed }; return; }   // r3174: the STRONGER ask kept (a vault unlock's «only if it failed» never replaces the start's)   // r3009: held — unread, not «not desired»: the restore runs at the lift
    if (state.unpublishOwed && !state.desired) retryOwed(firstMs);   // r5334: a start retries a refused removal of its address
    noteOpen();
    if (!state.desired && !state.waits) return;   // (`waits`: a machine's own publish that the relay client left out)
    if (signInUnread()) { waitsSignIn = true; return; }   // asked again when it is known (signInMoved)
    if (!authEnabled()) { if (!waitSaid) log('[instance-url] not published again: no sign-in is on'); waitSaid = waitsSignIn = true; return; }   // r19339: what stands at the relay stays until a person unmaps it
    if (ifFailed && !state.error) return;
    if (nextTry) { if (healTimer) { clearTimeout(healTimer); healTimer = setTimeout(nextTry, firstMs); } return; }
    // The persisted URL is NOT cleared: frpc is its own long-lived process, so
    // the mapping usually outlives a VibeSpace restart. We re-assert it anyway
    // (writing the proxy config is idempotent) and only a FAILURE is news.
    let left = retries;
    const attempt = nextTry = async () => {
      healTimer = null;
      if (!state.desired && !state.waits) { nextTry = null; return; }   // unmapped while the cycle waited
      try {
        await doPublish({});
        nextTry = null;
        emit();
        log(`[instance-url] republished ${state.url}`);
      } catch (e) {
        if (e && e.code === 'publish_no_sign_in') { nextTry = null; waitsSignIn = true; emit(); return; }   // the sign-in went between two tries: no failure of the relay, and no further try before it is back
        state.error = e.message; save(); emit();
        if (--left > 0) healTimer = setTimeout(attempt, delayMs);
        else { nextTry = null; log('[instance-url] gave up republishing: ' + e.message); }
      }
    };
    healTimer = setTimeout(attempt, firstMs);
  }
  /** the sign-in went on or off in this hub (src/auth.js): the row and the notice say it, and a start that waited for it publishes now */
  function signInMoved() { emit(); if ((waitsSignIn || state.waits) && !signInUnread()) { waitsSignIn = false; restore({ firstMs: 0 }); } }   // (no sign-in after all: it waits on)
  const stop = () => { if (healTimer) { clearTimeout(healTimer); healTimer = null; } nextTry = null; stopped = true; if (owedTimer) { clearTimeout(owedTimer); owedTimer = null; } };

  function registerRoutes(app) {
    app.get('/api/instance-url', (req, res) => res.json(status()));
    app.post('/api/instance-url/publish', async (req, res) => {
      if (!require('./own-press.js').ownPress(req, res, 'Putting this VibeSpace on a public address')) return;
      try { res.json(await publish({ sub: req.body?.sub })); }
      catch (e) { res.status(e.status || 400).json({ error: e.message, ...(e && e.code ? { code: e.code } : {}) }); }   // B-1217 its round: the relay's code (the page words it); r3174: the store's own status (503 while instance-url.json is held)
    });
    app.delete('/api/instance-url/publish', async (req, res) => {
      try { res.json(await unpublish()); }
      catch (e) { res.status(e.status || 400).json({ error: e.message, ...(e && e.code ? { code: e.code } : {}) }); }   // r3174: the store's own status (503 while instance-url.json is held)
    });
  }

  return { url, effective, operatorUrl, standing, leaveOut, ownNames, nameProven, signInMoved, noteOpen, status, publish, ensurePublished, unpublish, restore, stop, registerRoutes, onChange, PROXY_NAME, _hold: hold };
}

module.exports = { create, PROXY_NAME };
