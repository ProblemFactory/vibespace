'use strict';
/**
 * SIGN IN AGAIN ON AN ACCOUNT THAT STANDS (row B-8764, its second commit; 主开发 r18776, lane bl-fleet) — for a harness whose sign-in is one JSON file in the account's own folder and whose
 * descriptor says how it is made anew (`creds.signInAgain`: Codex). Before this a person whose Codex sign-in was dead could only remove the account and add it anew.
 *
 *   A PRESS, A TERMINAL, THE VENDOR'S OWN SIGN-IN. The hub hands the page a command line and asks nobody anything: no request of its own, no reading, no turn.
 *   INTO A FRESH FOLDER inside the account's (`.vibespace-signin-<attempt>`, 0700): it is no account and no list names it. The old sign-in stands untouched until the new one is there.
 *   WHOSE IT IS is judged before anything is moved, by the one law (src/account-identity.js, its before and after): the SAME person in the SAME workspace, by what each file itself says.
 *     Another account, another workspace, a file that names nobody (the old one or the new): nothing is changed, and the person is told, with the way to add it. A file that could not be
 *     READ says nothing about whose it is: it is asked again (READ_MS, counted while the same trouble stands at every look; one that a stop of the hub left, for the disk may come later than the hub, MOST_MS), and only then is it an end.
 *   IT LANDS BY ONE RENAME (accounts.landSignIn), its bytes on disk before it. A program that runs on this account and holds the old one in memory does not put it back: codex reads the file
 *     again before it asks for a refresh and takes a changed one instead, and a refused refresh writes nothing (its published source, login/src/auth/manager.rs at 0.153.4 and 0.177.3; from
 *     the second on it also writes only over the very sign-in it had read).
 *   IT IS TAKEN AWAY AT EVERY END: landed, refused, cancelled, its terminal closed, its time over (MOST_MS: the vendor's code is good for 15 minutes), the account removed (its folder goes with
 *     it). A new start of the hub takes up what stood (`resume`): one that was finished meanwhile is judged, one whose terminal lives on is watched on. What the vendor's program writes
 *     after an end, the command line takes away itself. Where the look at such a start failed for another reason than «not there», nothing of that account is taken up or away: it is
 *     asked again (at every look for BLIND_MS, then every SLOW_MS), and a press there is told that nobody can look, with «start over».
 *   HOW IT ENDED IS HEARD: by the page that pressed, which asks for it (`outcome`: on a phone its socket sleeps while the person signs in elsewhere), and by every other page through a notice,
 *     which waits until a page is open.
 *   ONE AT A TIME for an account: a second press is told so; «start over» names the one it ends.
 *   A FIRST SIGN-IN (row B-6631) goes by the same road, from «Add» on and as often as it takes: its record says that nobody ever signed in on it (`neverSignedIn`), so whoever finishes it is right.
 *     In a fresh folder as well, one at a time: no terminal writes into the account's own. It lands only where no sign-in lies by then, and with the landing, or with any sight of a sign-in there
 *     (a press, a look, a start of the hub, the accounts list's own reading), the mark is gone, with no page needed. One that somebody was signed in on, and is signed out, has none: it is matched, or refused.
 *   WHILE THE ACCOUNTS ARE HELD (their file could not be read: none is known) nothing is judged, moved or taken away: an account that cannot be looked up is not one that was removed.
 *
 * Its own reads and writes are off the loop. Two small steps of others are not: the fresh folder's links (the descriptor's seedDir) and the landing itself (a rename, the row's facts read anew).
 * Class ORCH. Gates: scripts/test-signin-again.mjs, scripts/test-signin-again-chrome.mjs.
 */
const fsp = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const IDENT = require('../account-identity.js');

const PREFIX = '.vibespace-signin-', UNREAD = 'unread' /* the name of an attempt that cannot be looked at */, BEGUN = '.begun', ENDED = '.ended', LANDING = '.landing';
const MOST_MS = 16 * 60e3, LOOK_MS = 2000, READ_MS = 60e3, BLIND_MS = 5 * 60e3, SLOW_MS = 60e3, TELL_MS = 24 * 3600e3;
const i18nKey = (s) => s;
const WORDS = Object.freeze({
  same: i18nKey('✓ Signed in again on “{name}”.'),
  another: i18nKey('You signed in to {who}, another account than “{name}”, so nothing was changed. To add that one, use “+ Add ChatGPT account…” in Manage Agents.'),
  workspace: i18nKey('You signed in to {who} in another workspace than “{name}”, so nothing was changed. To add that one, use “+ Add ChatGPT account…” in Manage Agents.'),
  unmatched: i18nKey('This sign-in could not be matched to “{name}”, so nothing was changed. To add it, use “+ Add ChatGPT account…” in Manage Agents.'),
  unfinished: i18nKey('The sign-in on “{name}” was not finished. The old one stands as it was.'),
  first: i18nKey('✓ “{name}” is signed in.'),
  notFinished: i18nKey('The sign-in on “{name}” was not finished.'),
  nobody: i18nKey('The sign-in on “{name}” ended without a sign-in that can be read, so nothing was kept. Begin it again in the “…” menu of the account.'),
  notPlaced: i18nKey('The sign-in on “{name}” could not be put in place ({code}). Begin it again in the “…” menu of the account.'),
  unplaced: i18nKey('The new sign-in on “{name}” could not be put in place ({code}). The old one stands; sign in again.'),
});
const noticeKey = (attempt) => `signin-again-${attempt}`;
const named = (r) => !!(r && (r.seat || r.address));
/** → 'same' | 'another' | 'unmatched'. The law's «nothing to disagree with» is no match here: a press on a row that stands needs both sides to name somebody (r18776 (1)) */
function judge(before, after) {
  if (!named(before) || !named(after)) return 'unmatched';
  const v = IDENT.beforeAfterVerdict({ before, after });
  return v === 'same' ? 'same' : v === 'different' ? 'another' : 'unmatched';
}
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const codeOf = (e) => (e && e.code) || 'failed';

/** `programOf(harness)`: the program the hub's own conversations run (or null: the one the terminal's shell finds) · `notice(key, words, params, { level, journal })` → how many pages it reached ·
 *  `pages()`: how many are open · `signedIn(id, first)`: one has landed; `first` = finalize's answer where it is the account's first, else null */
function create({ accounts, harnessOf, programOf = () => null, signedIn = () => { }, notice = () => 0, pages = () => 1, log = console, now = Date.now, lookMs = LOOK_MS, mostMs = MOST_MS, readMs = READ_MS }) {
  const standing = new Map();    // account id → { attempt, dir, at, left?: a stop of the hub left it, stuck?: { what, at, look } }
  const ended = new Map();       // account id → how its last one ended: { attempt, what, params, at, told }
  const beginning = new Set();   // a press that is being answered
  const blind = new Map();       // account id → { why, since, next, said }: what a stop of the hub left there could not be looked at
  let timer = null, due = 0, looks = 0, looking = null, taken = null, waits = null;

  const held = () => { try { return !!(typeof accounts.held === 'function' && accounts.held()); } catch { return true; } };
  const credsOf = (a) => { try { const c = a && harnessOf(a.backend || 'claude').creds; return c && c.signInAgain && a.type === 'subscription' ? c : null; } catch { return null; } };
  const folderOf = (id, a) => accounts._acctDir(a.backend || 'claude', id);
  const gone = (id, dir) => fsp.rm(dir, { recursive: true, force: true }).catch((e) => log.warn(`[signin-again] ${id}: its fresh folder could not be taken away (${(e && e.code) || 'failed'})`));
  /** → { text } (null: it is not there) | { unread: why } */
  const textOf = async (file) => { try { return { text: await fsp.readFile(file, 'utf-8') }; } catch (e) { return codeOf(e) === 'ENOENT' ? { text: null } : { unread: codeOf(e) }; } };
  /** who the sign-in in `dir` says it is, by the harness's own reader over one read → { who: its identity record, or null where no file is } | { unread: why }: it could not be read, or it is
   *  half written (a program that renews it writes in place). That says nothing about whose it is. `signed`: it holds a sign-in, whether or not it names anybody */
  const whoIn = async (a, c, dir) => {
    const file = path.join(dir, c.authFile), { text, unread } = await textOf(file);
    if (unread) return { unread }; if (text === null) return { who: null };
    try { JSON.parse(text); } catch { return { unread: 'half-written' }; }
    const rd = { readText: (f) => { if (path.resolve(f) !== path.resolve(file)) throw Object.assign(new Error('not read'), { code: 'ENOENT' }); return text; } };
    let auth = null; try { auth = c.folderIdentityOf(dir, rd); } catch { auth = null; }
    let signed = false; try { signed = c.parseAuthFile(file, rd).loggedIn === true; } catch { signed = false; }
    return { who: IDENT.identityRecordOf({ harness: a.backend || 'claude', auth }), signed };
  };
  /** no sign-in lies there: no file, or one that is whole and holds none */
  const bare = (at) => !at.unread && at.signed !== true;
  /** the hub sees a sign-in in the folder of an account that still says «nobody ever signed in»: it is somebody's from here on */
  const claim = (id, a, at) => { if (a.neverSignedIn !== true || !at.signed) return null; try { return accounts.finalizeCodexSubscription(id); } catch (e) { log.warn(`[signin-again] ${id}: its first sign-in could not be noted (${(e && e.code) || 'failed'})`); return null; } };
  /** the fresh folders that lie in an account's → { dirs } | { unread: why } */
  const leftIn = async (id, a) => { let names; try { names = await fsp.readdir(folderOf(id, a)); } catch (e) { if (codeOf(e) !== 'ENOENT') return { unread: codeOf(e) }; names = []; } return { dirs: names.filter((n) => n.startsWith(PREFIX)).map((n) => path.join(folderOf(id, a), n)) }; };
  const untold = () => [...ended.values()].some((e) => !e.told);
  /** the next look: soon while something stands or waits to be told, and for one that nobody can look at when it is asked again; a clock that is set for later gives way */
  const arm = () => {
    const wait = standing.size || untold() ? lookMs : blind.size ? Math.max(lookMs, Math.min(...[...blind.values()].map((b) => b.next)) - now()) : 0;
    if (!wait || (timer && due <= now() + wait)) return;
    clearTimeout(timer); due = now() + wait; timer = setTimeout(() => { timer = null; look().catch(() => { }); }, wait); if (timer.unref) timer.unref();
  };

  /** THE PRESS → { ok, attempt, loginCmd } | a refusal by name: { status, code, at?, attempt? }. Nothing is opened where nothing could be matched later. `over`: the attempt this one ends */
  async function begin(id, { over = null } = {}) {
    const a = accounts.get(id), c = credsOf(a);
    if (!c) return { status: 400, code: 'signin_no_door' };
    if (beginning.has(id)) return { status: 409, code: 'signin_open', at: now(), attempt: null };
    beginning.add(id);
    try {
      await resume(); await look();   // what a stop of the hub cut, and what was finished since the last look, count first
      if (blind.has(id)) { await takeIn([id]); await look(); }
      const nobody = blind.get(id), open = standing.get(id);
      if (nobody && over !== UNREAD) return { status: 409, code: 'signin_left', why: nobody.why, attempt: UNREAD };   // one that a person finished may lie there: it goes only where a person starts over
      if (open && over !== open.attempt) return { status: 409, code: 'signin_open', at: open.at, attempt: open.attempt };
      let old = await whoIn(a, c, folderOf(id, a));
      for (let i = 0; i < 3 && old.unread; i++) { await pause(100); old = await whoIn(a, c, folderOf(id, a)); }
      if (old.unread && old.unread !== 'half-written') return { status: 409, code: 'signin_unread', why: old.unread };   // that is no word about whose it is; one that stays torn names nobody
      claim(id, a, old);
      const first = bare(old) && a.neverSignedIn === true;
      if (!first && (old.unread || judge(old.who, old.who) !== 'same')) return { status: 409, code: 'signin_unmatched' };   // it would not even match itself: no address, or no workspace beside it
      const last = ended.get(id); if (over && last && (last.attempt === over || over === UNREAD) && (last.what === 'same' || last.what === 'first')) return { status: 409, code: 'signin_done' };   // the one it would end was finished, and has landed, were it in this very press
      standing.delete(id); ended.delete(id); blind.delete(id);
      for (const dir of (await leftIn(id, a)).dirs || []) await gone(id, dir);   // the one that is started over, or one that no hub remembers
      const attempt = crypto.randomBytes(6).toString('hex'), dir = path.join(folderOf(id, a), PREFIX + attempt), at = now();
      await fsp.mkdir(dir, { mode: 0o700 });
      c.seedDir(dir);
      await fsp.writeFile(path.join(dir, BEGUN), JSON.stringify({ attempt, at, ...(first ? { first } : {}) }), { mode: 0o600 });
      if (!accounts.get(id)) { if (!held()) await gone(id, dir); return { status: 404, code: 'signin_no_door' }; }   // removed while this was made
      standing.set(id, { attempt, dir, at, first }); arm();
      let prog = null; try { prog = programOf(a.backend || 'claude'); } catch { prog = null; }
      return { ok: true, attempt, loginCmd: c.signInAgain.command(dir, prog || undefined) };
    } finally { beginning.delete(id); }
  }

  /** AN END: said by name, and the fresh folder goes. `st` is still the one that stands (a press that started over took it out) */
  async function finish(id, st, what, params = {}) {
    if (standing.get(id) !== st) return;
    if (st.first) what = { same: 'first', unfinished: 'notFinished', unplaced: 'notPlaced' }[what] || what;   // no old one stands behind it
    standing.delete(id);
    const a = accounts.get(id);
    log.log(`[signin-again] ${id}: ${what}`);
    if (a) { ended.set(id, { attempt: st.attempt, what, params: { name: a.name || id, ...params }, at: now(), told: false }); tell(); }
    await gone(id, st.dir);
  }
  const levelOf = (what) => (['same', 'unfinished', 'first', 'notFinished'].includes(what) ? 1 : 2);
  /** to the pages that are open; where none is, it waits for one (a day at most) */
  function tell() {
    for (const [id, e] of ended) {
      if (e.told) continue;
      if (now() - e.at > TELL_MS) { e.told = true; continue; }
      let n = 0; try { n = pages() > 0 ? notice(noticeKey(e.attempt), WORDS[e.what], e.params, { level: levelOf(e.what), journal: `${id}: ${e.what}` }) : 0; } catch { n = 0; }
      if (n > 0) e.told = true;
    }
  }
  /** THE PAGE THAT PRESSED ASKS → { open: true } | how it ended: { key, what, level, words, params } | null: that attempt counts for nothing any more */
  async function outcome(id, attempt) {
    if (held()) return { open: true };
    await resume();
    const st = standing.get(id), e = ended.get(id);
    if ((st && st.attempt === attempt) || blind.has(id)) return { open: true };
    return e && e.attempt === attempt ? { key: noticeKey(attempt), what: e.what, level: levelOf(e.what), words: WORDS[e.what], params: e.params } : null;
  }

  async function land(id, st) {
    const a = accounts.get(id), c = credsOf(a); if (!c) return undefined;   // the next look says what became of it
    const fresh = path.join(st.dir, c.authFile), before = await whoIn(a, c, folderOf(id, a)), after = await whoIn(a, c, st.dir);
    const mark = after.unread || after.who ? {} : await textOf(path.join(st.dir, LANDING)), unread = after.unread || before.unread || mark.unread;
    /** it could not be done at this look: the next one tries again, and only where the SAME trouble has stood at every look for that long is it an end. `what`: 'half-written', 'unread', 'step' (the last one before the rename) */
    const notYet = (what, why) => { const s = st.stuck; if (!s || s.what !== what || s.look < looks - 1) st.stuck = { what, at: now() }; st.stuck.look = looks; return now() - st.stuck.at <= (st.left && what !== 'half-written' ? mostMs : readMs) ? undefined : finish(id, st, what !== 'half-written' ? 'unplaced' : st.first && after.unread ? 'nobody' : 'unmatched', { code: why }); };
    if (unread) return notYet(unread === 'half-written' ? unread : 'unread', unread);
    let first = claim(id, a, before);
    if (!after.who && typeof mark.text === 'string') { try { signedIn(id, first); } catch { } return finish(id, st, 'same'); }   // a stop of the hub fell between the rename and this folder's end
    const alone = !!st.first && bare(before) && a.neverSignedIn === true;   // …still: the mark is asked at the landing too
    if (alone && !after.signed) return finish(id, st, 'nobody');
    const v = alone ? 'same' : judge(before.who, after.who);
    if (v === 'another' && after.who.address) return finish(id, st, after.who.address === before.who.address ? 'workspace' : 'another', { who: after.who.address });
    if (v !== 'same') return finish(id, st, 'unmatched');
    try {
      const h = await fsp.open(fresh, 'r+'); try { await h.chmod(0o600); await h.sync(); } finally { await h.close(); }
      await fsp.writeFile(path.join(st.dir, LANDING), '', { mode: 0o600 });
      if (standing.get(id) !== st || held() || !accounts.get(id)) return undefined;   // started over while this was read (its folder went with it), or the account was removed: the next look says so
      first = accounts.landSignIn(id, fresh, { first: alone }) || first;
    } catch (e) { return notYet('step', codeOf(e)); }
    try { signedIn(id, first); } catch { }
    return finish(id, st, 'same');
  }
  async function lookOnce() {
    looks++; const again = [...blind].filter(([id, b]) => !beginning.has(id) /* a press asks for its own */ && now() >= b.next).map(([id]) => id);
    if (again.length && !held()) await takeIn(again);
    for (const [id, st] of [...standing]) {
      if (held()) return;
      if (!accounts.get(id)) { standing.delete(id); await gone(id, st.dir); continue; }
      const end = await textOf(path.join(st.dir, ENDED)), code = String(end.text || '').trim();
      if (!/^\d+$/.test(code)) { if (now() - st.at > mostMs && !end.unread) await finish(id, st, 'unfinished'); }
      else if (code === '0') await land(id, st);
      else await finish(id, st, 'unfinished');
    }
    for (const id of [...ended.keys()]) if (!held() && !accounts.get(id)) ended.delete(id);
    tell();
  }
  const look = () => looking || (looking = lookOnce().finally(() => { looking = null; arm(); }));
  /** A NEW START OF THE HUB, once: the newest fresh folder of an account is watched on (the look above says what it came to, were it finished long ago), every other one goes. Where one of them
   *  could not be read nothing is decided for that account: the next look asks again */
  async function takeIn(ids) {
    for (const id of ids) {
      if (held()) { if (!blind.has(id)) blind.set(id, { why: 'held', since: now(), next: 0 }); continue; }
      const rec = accounts.get(id); if (!credsOf(rec) || standing.has(id)) { blind.delete(id); continue; }
      const found = [], left = await leftIn(id, rec); let why = left.unread || null;
      for (const dir of left.dirs || []) { const b = await textOf(path.join(dir, BEGUN)); if (b.unread) { why = b.unread; break; } let at = 0, first = false; try { const o = JSON.parse(b.text); at = Number(o.at) || 0; first = o.first === true; } catch { at = 0; } found.push({ dir, attempt: path.basename(dir).slice(PREFIX.length), at: Math.min(at, now()), first }); }
      if (why) { const b = blind.get(id) || { since: now() }; if (!b.said) log.warn(`[signin-again] ${id}: what a stop of the hub left there could not be read (${why}); it is asked again`); blind.set(id, { why, since: b.since, said: true, next: now() - b.since > BLIND_MS ? now() + SLOW_MS : 0 }); continue; }
      blind.delete(id); found.sort((x, y) => y.at - x.at);
      const go = found[0] && found[0].at > 0 ? found.shift() : null;
      for (const x of found) await gone(id, x.dir);
      if (go) standing.set(id, { ...go, left: true });
    }
  }
  async function takeUp() {
    const ids = (accounts.list().accounts || []).map((a) => a.id); await takeIn(ids);
    for (const id of ids) { const a = accounts.get(id), c = credsOf(a); if (c && a.neverSignedIn === true && !held()) claim(id, a, await whoIn(a, c, folderOf(id, a))); }
    await look();
  }
  function resume() {
    if (taken) return taken;
    if (held()) { if (!waits) { waits = setTimeout(() => { waits = null; resume().catch(() => { }); }, lookMs); if (waits.unref) waits.unref(); } return Promise.resolve(); }
    return (taken = takeUp().catch((e) => { log.warn(`[signin-again] what a stop cut could not be taken up (${(e && e.code) || 'failed'})`); }));
  }
  return { begin, look, resume, outcome, standing: () => [...standing.keys()] };
}

module.exports = { create, judge, WORDS, PREFIX, MOST_MS };
