// WHO ASKS WHETHER A SIGN-IN IS ON, AND WHAT EACH OF THEM MEANS (row B-bc56). Two words answer since a browser can be asked for an access code alone (src/first-open.js):
//   `guarded`   does whoever comes have to prove it first? Yes with a password, with single sign-on, and with an access code.
//   `enabled`   is there a password or single sign-on? An access code is neither: every program on the computer that runs VibeSpace can read it (data/first-open.json), so it keeps other computers out, and says nothing of who sits at this one.
// A question of the first kind asked by the second word lets everybody in where a code alone is asked. So every place of the hub that asks `enabled` (under any of its names: authEnabled, passwordEnabled, ssoEnabled) is a row here, and so is
// every place that was moved to `guarded`. Held by scripts/test-sign-in-asks.mjs: a place that is in no row is red, and so is a row whose words are no longer in the code. It also plays what the rows say, with the real modules.
// A new place: first decide which of the two it means, then write its row: what it does where a code alone is asked, and whether that is
//   'tighter'   it refuses, or holds back, what it lets through with a password       'same'   as with a password
//   'says'      nothing opens or closes by it, and what it says is right              'home'   the word itself, where it is made
//   'looser'    only by a ruling, named in the row
// The page's own modules (src/lib) are not here: what they ask decides what is drawn, and no door opens by it.

/** [file, the words as they stand in the code (a comment aside), what they mean: 'guarded' | 'enabled', with an access code alone…, which of the five, how often where it is more than once] */
const R = (file, rows) => rows.map(([text, asks, alone, is, times = 1]) => Object.freeze({ file, text, asks, alone, is, times }));
export const IS = Object.freeze(['tighter', 'same', 'says', 'home', 'looser']);

export const ROWS = Object.freeze([
  // ── handed on by the hub: one word a reader, and the reader's own rows below ──
  ...R('server.js', [
    ['if (clerkAuth.enabled) console.log(', 'enabled', 'the start says nothing of single sign-on', 'says'],
    ["Object.defineProperty(app.locals, 'authEnabled', { get: () => auth.enabled })", 'enabled', 'says no; who reads it is a row of its own below (src/routes/files.js)', 'says'],
    ["Object.defineProperty(app.locals, 'ssoEnabled', { get: () => auth.ssoEnabled })", 'enabled', 'says no: no single sign-on is there', 'says'],
    ["Object.defineProperty(app.locals, 'guarded', { get: () => auth.guarded })", 'guarded', 'says yes', 'same'],
    ['signIn: () => auth.guarded, login: (handle) => auth.loginOf(handle)', 'guarded', 'the book of decisions names the browser by its login, which the code gave it; without one it is nobody', 'same'],
    ['authEnabled: () => auth.enabled && !auth.signInUnread, asksCode: () => auth.asksCode', 'enabled', 'handed to src/port-forward.js: no public address for this VibeSpace\'s own port', 'tighter'],
    ['authEnabled: () => auth.enabled, asksCode: () => auth.asksCode, signInUnread: () => auth.signInUnread', 'enabled', 'handed to src/server/instance-url.js: no public address', 'tighter'],
    ['authEnabled: () => auth.enabled, publicUrl: () => instanceUrl.url()', 'enabled', 'handed to src/server/channels-wiring.js: the person\'s own sends keep the pace of an agent\'s', 'tighter'],
    ['authEnabled: () => auth.enabled, address: () => instanceUrl.url()', 'enabled', 'handed to src/routes/peer-link.js: no other VibeSpace is linked', 'tighter'],
  ]),
  // ── a public address at the relay: open to the whole internet, so a code alone is not enough ──
  ...R('src/server/instance-url.js', [
    ['authEnabled = () => true, asksCode = () => false, signInUnread = () => false', 'enabled', 'the hub hands the real word in (server.js)', 'says'],
    ['!!state.url && !!state.waits && (signInUnread() || !authEnabled())', 'enabled', 'an address that the relay client left out counts as down until a password is set', 'tighter'],
    ['const noSignInOn = () => !signInUnread() && !authEnabled();', 'enabled', 'yes: the row under Ports and one item in For you say so, in the words for an access code (`open` is then «code»)', 'says'],
    ['if (authEnabled() && !signInUnread()) return null;', 'enabled', 'the relay client starts without this VibeSpace\'s address', 'tighter'],
    ['authEnabled: !!authEnabled(),', 'enabled', 'says no, beside `open`, which says which of the two it is', 'says'],
    ["if (!authEnabled()) throw noSignIn();\n    if (!plugins)", 'enabled', 'a press on Publish is refused by name', 'tighter'],
    ["if (!authEnabled()) throw noSignIn();\n    if (state.url", 'enabled', 'a machine is not paired through the relay, and an address that stands is not handed out', 'tighter'],
    ["if (!authEnabled()) { if (!waitSaid) log('[instance-url] not published again", 'enabled', 'a start does not publish the address again; it is published once a password is set', 'tighter'],
  ]),
  ...R('src/port-forward.js', [
    ['authEnabled = () => true, asksCode = () => false, hubPort', 'enabled', 'the hub hands the real word in (server.js)', 'says'],
    ['this._authEnabled = authEnabled;', 'enabled', 'kept for the one that asks it', 'says'],
    ['_hubOpen(rec) { return this._isHub(rec) && !this._authEnabled(); }', 'enabled', 'this VibeSpace\'s own port gets no public address, no change of one, and none back at a start; one that stands is said on its row in the words for an access code', 'tighter'],
  ]),
  // ── another VibeSpace that is linked to this one reaches in from outside ──
  ...R('src/routes/peer-link.js', [
    ['authEnabled = () => false, address = () => null', 'enabled', 'the hub hands the real word in (server.js)', 'says'],
    ['if (!authEnabled()) return res.status(403).json(OPEN);', 'enabled', 'no code for a link is made', 'tighter'],
    ['linkable: !!authEnabled()', 'enabled', 'the page offers no link', 'tighter'],
    ['if (!authEnabled()) return refuse(req, res, 403, OPEN);', 'enabled', 'a link from before is refused, before its key is read', 'tighter'],
  ]),
  // ── is it the person, or an agent on this computer that asks by hand? An agent can read the code ──
  ...R('src/server/channels-wiring.js', [
    ['mayRun = () => false, authEnabled = () => false, publicUrl', 'enabled', 'the hub hands the real word in (server.js)', 'says'],
    ['getPrivateRooms: () => privateRooms, authEnabled, getTouches', 'enabled', 'handed on to src/routes/channels.js', 'says'],
  ]),
  ...R('src/routes/channels.js', [
    ["const authOn = () => !!(ctx && typeof ctx.authEnabled === 'function' && ctx.authEnabled());", 'enabled', 'what the person sends to a group, or to a conversation from the Channels window, starts turns at the pace of an agent\'s', 'tighter'],
  ]),
  // ── a door before the gate that lets a shell of this computer in without a word, where nobody has to prove anything ──
  ...R('src/routes/editor.js', [
    ["if (!ok && app.locals.guarded) return res.status(401).json({ error: 'unauthorized (session token required)' });", 'guarded', 'an editor opens for a conversation\'s own word alone', 'same'],
  ]),
  // ── what is told, and what is taken along ──
  ...R('src/routes/files.js', [
    ['authEnabled: !!req.app.locals.authEnabled, ssoEnabled: !!req.app.locals.ssoEnabled, asksCode: !!req.app.locals.asksCode', 'enabled', 'the page is told each of them by itself', 'says'],
  ]),
  ...R('src/routes/persistence.js', [
    ['vsPassword: !!auth?.enabled && !auth?.signinInInterface', 'enabled', 'an export offers no password to take along; the access code is no part of one', 'says'],
    ["sens.vsPassword && auth && auth.ssoEnabled) {", 'enabled', 'the password of a settings file is taken over, and the code is over with it', 'same'],
  ]),
  ...R('src/day-one.js', [
    ['function tourSteps({ ssoEnabled = false, authEnabled = false, asked = false } = {})', 'enabled', 'the page says each of them (src/lib/setup-flows.js)', 'says'],
    ["(!ssoEnabled && !authEnabled && !asked)", 'enabled', 'the first steps still offer to set a password, unless it was offered before', 'says'],
  ]),
  ...R('src/server/first-open-notice.js', [
    ['if (auth.guarded) { for (const i of openOf(t))', 'guarded', 'the item that says that nobody has to prove anything is over', 'same'],
  ]),
  ...R('src/server/vault-hooks.js', [
    ['if (auth && auth.enabled) {', 'enabled', 'a lock of the vault ends no browser, for the same code would let it in again; the words before the press say so (ruled: 主开发 r20214)', 'looser'],
  ]),
  ...R('src/login-page.js', [
    ["function loginHtml({ clerk = null, passwordEnabled = true,", 'enabled', 'this page is not shown: the one for a code is (src/first-open-page.js)', 'says'],
    ['const sub = passwordEnabled ? W.subPassword : W.subSso;', 'enabled', 'this page is not shown', 'says'],
    ["<p data-w=\"${passwordEnabled ? 'subPassword' : 'subSso'}\">", 'enabled', 'this page is not shown', 'says'],
    ['${passwordEnabled ? `\n', 'enabled', 'this page is not shown', 'says'],
    ['${clerkOn ? `${passwordEnabled ? `<div class="or"', 'enabled', 'this page is not shown', 'says'],
  ]),
  // ── the first home of the two words: the sign-in of a hub that answers browsers itself ──
  ...R('src/auth.js', [
    ['get enabled() { return this.passwordEnabled || !!this._clerk?.enabled; }', 'enabled', 'no', 'home'],
    ['get passwordEnabled() {', 'enabled', 'no', 'home'],
    ['get ssoEnabled() { return !!this._clerk?.enabled; }', 'enabled', 'no', 'home'],
    ['get asksCode() { return !!this._first && this._first.asks && !this.enabled; }', 'enabled', 'yes: a password or single sign-on takes its place', 'home'],
    ['get guarded() { return this.enabled || this.asksCode; }', 'guarded', 'yes', 'home'],
    ['useSsoState(() => !!this.ssoEnabled)', 'enabled', 'the login cookie is for this VibeSpace\'s own pages, as with a password', 'same'],
    ['if (this._first && this.enabled) this._first.drop();', 'enabled', 'the code stays', 'says'],
    ["return this.passwordEnabled ? '  Password auth: ENABLED' : null;", 'enabled', 'the start says the code\'s own line', 'says'],
    ['if (this._held || !this.passwordEnabled) return null;', 'enabled', 'no record of a password to take along', 'says'],
    ['if (!this.passwordEnabled || this._hash(envPw, this._state.salt) !== this._state.passwordHash) {', 'enabled', 'a password that the start brings with it is set, and the code is over', 'same'],
    ['if (this.passwordEnabled) return {};', 'enabled', 'no password was there before this start', 'says'],
    ['if (this._held || !this.passwordEnabled) return false;', 'enabled', 'no password is right, for there is none', 'tighter'],
    ['passwordEnabled: this._held ? false : this.passwordEnabled, held', 'enabled', 'that page is not shown', 'says'],
    ['if (!this.asksCode) return this.enabled ? res.status(409)', 'enabled', 'not reached: the code is read', 'says'],
    ["if (this.asksCode) return res.status(401).json({ error: 'A code is asked here, no password', code: 'first-wrong' });\n      if (!this.enabled) return res.json({ success: true });", 'enabled', 'a password is refused one line above; «yes» to any is said only where nobody has to prove anything', 'same'],
    ['if (this.guarded && !this.passwordEnabled && !this.requestAuthed(req)) return res.status(401)', 'guarded', 'a password is set only by a browser that is in', 'same'],
    ['if (this.passwordEnabled) {', 'enabled', 'no password is asked for before the first one is set: the line above asked for the login', 'same'],
    ['if (!this.passwordEnabled) return res.json({ success: true, enabled: this.enabled });', 'enabled', 'there is none to take away', 'says'],
    ["return res.json({ success: true, enabled: this.enabled });", 'enabled', 'the answer after a password was taken away, where no code is asked from then on', 'says', 2],
  ]),
  // ── the second home: the interface, which holds the sign-in where the hub is behind it ──
  ...R('src/interface/signin.js', [
    ['const passwordEnabled = () => !!held || !!(state && state.passwordHash);', 'enabled', 'no', 'home'],
    ['const enabled = () => passwordEnabled() || sso();', 'enabled', 'no', 'home'],
    ['const asksCode = () => !!first && first.asks && !enabled(), guarded = () => enabled() || asksCode();', 'guarded', 'a code is asked, and whoever comes proves it', 'home'],
    ["enabled: enabled(), password: passwordEnabled(), sso: sso(), code: asksCode()", 'enabled', 'the hub is told each of them by itself', 'says'],
    ['if (enabled()) first.drop();', 'enabled', 'the code stays', 'says'],
    ['if (held || !passwordEnabled()) return false;', 'enabled', 'no password is right, for there is none', 'tighter'],
    ['if (!passwordEnabled() || T.hashMatches(', 'enabled', 'a password that the start brings with it is set, and the code is over', 'same'],
    ['if (passwordEnabled() || !generate) return {};', 'enabled', 'no password was there before this start', 'says'],
    ['passwordEnabled: held ? false : passwordEnabled(), held', 'enabled', 'that page is not shown', 'says'],
    ['if (!asksCode()) return enabled() ? json(res, 409', 'enabled', 'not reached: the code is read', 'says'],
    ['if (!enabled()) return json(res, 200, { success: true }, cookies);', 'enabled', 'not reached: a password is refused above it', 'same'],
    ['if (guarded() && !passwordEnabled() && !authed(req, facts.secure)) return json(res, 401', 'guarded', 'a password is set only by a browser that is in', 'same'],
    ['if (passwordEnabled()) {', 'enabled', 'no password is asked for before the first one is set: the line above asked for the login', 'same'],
    ['if (!passwordEnabled()) return json(res, 200, { success: true, enabled: enabled() }, cookies);', 'enabled', 'there is none to take away', 'says'],
    ['if (enabled()) tellEnded(before);', 'enabled', 'not reached: where a code is asked from then on, the lines above ended every login but one', 'same'],
    ['return json(res, 200, { success: true, enabled: enabled() }, T.clearLines(', 'enabled', 'the answer after a password was taken away, where no code is asked from then on', 'says'],
    ['get enabled() { return enabled(); }', 'enabled', 'no', 'home'],
    ['enabled: enabled(), scrypts', 'enabled', 'a figure for the journal', 'says'],
  ]),
  ...R('src/interface/main.js', [
    ["t.enabled ? 'sign-in on' : t.asksCode ? 'an access code asked' : 'sign-in off'", 'enabled', 'the line of the start says that a code is asked', 'says'],
  ]),
  // ── …and the hub's copy of what the interface said ──
  ...R('src/server/piped-auth.js', [
    ['get passwordEnabled() { return this.#told ? !!this.#told.password : true; }', 'enabled', 'no', 'home'],
    ['get enabled() {', 'enabled', 'no', 'home'],
    ['return this.#told ? !!this.#told.enabled : true;', 'enabled', 'no', 'home'],
    ['this.#told.code === true && !this.#told.enabled;', 'enabled', 'yes, a code is asked', 'home'],
    ['get ssoEnabled() { return this.#told ? !!this.#told.sso : !!this._clerk?.enabled; }', 'enabled', 'no', 'home'],
  ]),
]);

/** where the word is made, it goes by shorter names */
export const HOMES = Object.freeze(['src/auth.js', 'src/interface/signin.js', 'src/interface/main.js', 'src/server/piped-auth.js']);
/** the old word, by every name it goes by: of the hub's sign-in object, as it is handed on, and taken out of that object under its own name */
const OLD = /\b(?:_?authEnabled|ssoEnabled|passwordEnabled)\b|(?:[aA]uth|signin|signIn)(?:\(\))?(?:\?\.|\.)enabled\b|(?:[aA]uth|signin|signIn)\[['"`](?:enabled|ssoEnabled|passwordEnabled)['"`]\]|\b(?:enabled|ssoEnabled|passwordEnabled)\b[^{}\n]{0,80}\}\s*=\s*(?:\w+\.){0,3}\w*[aA]uth\b/g;
const OLD_AT_HOME = /\b(?:ssoEnabled|passwordEnabled)\b|\b(?:this|t)\.enabled\b|\btold\.enabled\b|\benabled\(\)|\bget enabled\b|\bconst enabled\b/g;
const spots = (text, needle) => { const out = []; for (let i = text.indexOf(needle); i >= 0; i = text.indexOf(needle, i + needle.length)) out.push([i, i + needle.length]); return out; };

/**
 * THE TABLE AGAINST THE CODE. `files`: Map name → its text, comments taken out, and no blank at a line's end.
 * → { asked: how often the old word stands in the code, loose: [file:line: the words] in no row, gone: [rows whose words are not there, or not as often] }
 */
export function judge(files, rows = ROWS) {
  let asked = 0; const loose = [], gone = [];
  for (const r of rows) { const n = files.has(r.file) ? spots(files.get(r.file), r.text).length : 0; if (n !== r.times) gone.push(`${r.file}: «${r.text.replace(/\s+/g, ' ').slice(0, 110)}» ${n ? `stands there ${n} times, not ${r.times}` : 'is not there any more'}`); }
  for (const [file, text] of files) {
    const held = rows.filter((r) => r.file === file).flatMap((r) => spots(text, r.text));
    for (const m of text.matchAll(HOMES.includes(file) ? OLD_AT_HOME : OLD)) {
      asked++; if (held.some(([a, b]) => m.index >= a && m.index + m[0].length <= b)) continue;
      const line = text.slice(0, m.index).split('\n').length; loose.push(`${file}:${line}: …${text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ').trim()}…`);
    }
  }
  return { asked, loose, gone };
}
