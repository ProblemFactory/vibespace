// THE CHANNEL ACCOUNT DIALOGS (docs/design-integrations-per-account.zh.md r4
// §2.2 / §2.5 / §3 / §8.1 #2–#5, #11–#12, D1 / D3 / D4 / D5 / D8; lane
// integrations chunk 3). A channel account is added, re-authorized, edited,
// duplicated and removed EXACTLY the way a storage mount is — the owner's
// ruling ("oauth部分的设计你应该参考一下remote … 尽量让我们vibespace里的各种
// feature的UX和逻辑保持一致"), so every dialog here is the storage dialog
// component (src/lib/mounts-dialog.js, D1): `mountsDialog` with `when:` fields
// (Connect an account / Edit / Duplicate), `wireOAuthConnect` for the in-dialog
// consent block, `reauthDialog` (the storage `_showDriveReauthDialog` shape)
// for Re-authorize. THIS FILE HOLDS NO FIELD RENDERER — only field SPECS —
// and scripts/test-oauth-field-parity.mjs keeps it so (§3 of the census: the
// renderer's own spellings are written by the module alone; §4: the shared
// labels / options / buttons carried by both features).
//
// THE OAUTH CLIENT FIELD (§2.2): `OAuth client` = one select, `Preset:
// {label}` per preset the ONE env reader offers (Google: `drivePresets()`,
// Lark: the integration store's cluster reader — reaching us as `{key,label}` on the digest)
// plus `Custom (own client id/secret)`; no Built-in entry (Gmail / Lark have
// no fallback client); presets[0] preselected, `custom` when there are none;
// the registry row's `clientHint` as the hint line; `Custom <field label>`
// inputs inline (the registry's labels, placeholders and help); a custom
// client whose type declares a console setup (Lark: the redirect URL) draws
// it as a read-only copy row + one hint line per prerequisite.
//
// FROM STORAGE (2.369.195, the mount → channel door): a storage mount that
// holds its OWN client of the vendor this type signs in with (a Drive /
// Gmail mount's custom Google client, for Gmail) is offered as `From
// storage: {name} (custom client …)` in the Connect and Re-authorize
// selects — listed by `GET /api/channels/oauth/mount-clients?kind=` (no
// secret, only the id's prefix) and sent as `fromMount: <mountId>`; the
// SERVER copies the id + secret onto the account (decrypted with the mounts'
// key, re-sealed under the channels'), so the secret never passes through
// this page. The account is then an ordinary `Custom client`.
//
// THE CHOICE LIVES ON THE ACCOUNT (§2.3): a preset is sent as `clientPreset:
// '<k>'` (the storage spelling), a custom client as `clientId` +
// `clientSecret` beside `clientPreset:'custom'`; the server seals the secret
// under .channels-key at once. Switching the client IS a re-authorization
// (the mount semantics): Edit's Save opens Re-authorize with the new client,
// never a silent re-point (a token is bound to the client it was minted
// under).
//
// XSS LAW: account names, preset labels, app ids and principal names are user
// or vendor strings synced to every client — they reach the DOM only through
// the component (textContent) or `el()` here; nothing below writes innerHTML.
import { fetchJson, showToast, showConfirmDialog, createModalShell } from './utils.js';
import { t as tr, deviceLocale } from './i18n.js';
import { dateOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { pushClaimOptions } from './value-words.js'; // lane ui-language: the push declaration's options, one list
import { needLine } from './need-line.js'; // lane ui-needs-a-button (channels-accounts-4): a reference with its release door
import { techFold } from './plain-words.js'; // lane ui-plain-words: the vendor's scope names fold
import { mountsDialog, wireOAuthConnect, reauthDialog, wireStepPaste, api as mountsApi } from './mounts-dialog.js';
import { routeErrorText, routeErrorDoor, policyModeText } from './channel-words.js';
import * as P from '../channel-policy.js';
import { narrowRowVerdict, consentEndOf, accountRemoveWords, withApiLeft } from '../channel-caps.js';   // lane lark-consent-chain ADDENDUM 1: the narrowing row only where the vendor can refuse; lane lark-signin-dialog: a consent's end
import { ownerPolicyModel, guardRowsEl, showAccountReachDialog } from './channel-reach-editor.js';   // lanes account-policy-door + guards-door: the policy row's model and guard rows
import { icon, el, btn } from './channel-chrome.js';
import { accountTitle } from './channel-avatar.js';   // lane channels-badges: the badge's hover title and the card's name are ONE spelling
// PURE, bundled: the row's `signinName` (the brand of the sign-in page — Gmail signs in with Google)
import * as R from '../integration-registry.js';
import { browserSignInFold } from '../may-use-model.js';   // B-e630: the fold's verdict over the grant facts (PURE)
import { setupFold, refusalNotes, lacksLines } from './oauth-setup-card.js';   // lane oauth-setup-instructions: the setup card (the client type, the exact addresses, the console)
import * as CR from '../consent-road.js';   // lane oauth-relay-road (PURE): does a relay page send THIS page's browser back (the custom app's setup rows)

/** The channel side's consent routes — the storage `/api/mounts/gdrive-auth/*`
 *  shape (§2.4): START → `{flowId, url, flow}`, STATUS `?flowId=` → `{token}`
 *  once signed in (the token IS the flow id — the handle Connect submits),
 *  CALLBACK = the paste-back. */
/** B-7aef: a refusal's «Enable this account» door — the channels panel's own one-press enable (PUT the account { enabled: true });
 *  `after` runs once the hub answers yes (the caller loads or sends again). null when the refusal carries no door. */
export function accountEnableDoor(r, { after = null } = {}) {
  const d = routeErrorDoor(r);
  if (!d) return null;
  return { label: d.label, door: d.door, run: async () => {
    const res = await fetchJson(`/api/channels/adapters/${encodeURIComponent(d.account)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: true }) });
    if (!res || res.error) { showToast(routeErrorText(res), { type: 'error' }); return; }
    showToast(tr('The account is enabled — try again'));
    if (typeof after === 'function') after();
  } };
}

export const CHANNEL_OAUTH_ENDPOINTS = Object.freeze({
  start: '/api/channels/oauth/start',
  status: '/api/channels/oauth/status',
  callback: '/api/channels/oauth/callback',
  narrow: '/api/channels/oauth/narrow',   // owner ruling 2026-09-28: the one retry without the optional scopes
  cancel: '/api/channels/oauth/cancel',   // lane gmail-connect-wall: the one-press Cancel (and a close that ends a sign-in needing the dialog)
});
const enc = encodeURIComponent;
const PASTE_PLACEHOLDER = 'http://127.0.0.1:…/?state=…&code=…';
/** design 012 (Slack S1): an account type that signs in by PASTING a token (the registry row's `signin: 'paste'` —
 *  Slack: each person's own app, no OAuth client to choose): the client field becomes the steps, the paste box
 *  takes a secret (drawn as dots) with its own hint and placeholder. Gated on the ROW, never on a kind. */
const isPasteSpec = (x) => { const row = x ? R.rowById(x.integration || x.kind) : null; return !!(row && row.signin === 'paste'); };
/** design 018: the paste type's select value for "no workspace app — make your own" (the route's `clientPreset:'paste'`). */
const PASTE_CHOICE = 'paste';
/** lane dc-channels-consent (F3): the paste row's DECLARED words and facts (src/integration-registry.js `paste`) — this
 *  file is their renderer and names no vendor. */
const pasteOf = (x) => { const row = x ? R.rowById(x.integration || x.kind) : null; return (row && row.signin === 'paste' && row.paste) || null; };
function pasteSteps(spec) {
  return pasteOf(spec).steps.map((s) => tr(s, { label: signinOf(spec) }));
}
/** design 017 (Slack: two pastes, nothing to choose in Slack): the Connect dialog's paste type is THREE NUMBERED STEPS —
 *  ① a one-time setup token (the server makes the app with it once and keeps nothing), ② the app's own install page,
 *  ③ the User OAuth Token, sent by the dialog's Connect. A step not reached yet is FOLDED (its title only), never a
 *  greyed button; the fallback fold ("make the app yourself") holds the manifest link, "Copy app setup" and the exact
 *  clicks, and opens step ③. The app made in step ① is REMEMBERED in this browser (its id, name and workspace — never
 *  a token), so a dialog closed after step ① opens at step ②. Each paste names its BOX (`config` / `user`): a token
 *  pasted into the wrong one is refused by its shape and worded here (`detail.code`). */
const PASTE_REMEMBER_MS = 30 * 24 * 3600e3;
const rememberKey = (kind) => `vs-paste-app:${kind}`;
function recallApp(kind, idShape) {
  try {
    const x = JSON.parse(localStorage.getItem(rememberKey(kind)) || 'null');
    return x && typeof x.appId === 'string' && new RegExp(idShape).test(x.appId) && Date.now() - Number(x.at) < PASTE_REMEMBER_MS ? x : null;
  } catch { return null; }
}
function rememberApp(kind, facts) {
  const keep = { appId: facts.appId, appName: facts.appName || null, teamName: facts.teamName || null, installUrl: facts.installUrl || null, at: Date.now() };
  try { localStorage.setItem(rememberKey(kind), JSON.stringify(keep)); } catch {}
  return keep;
}
function forgetApp(kind) { try { localStorage.removeItem(rememberKey(kind)); } catch {} }
/** The manifest JSON inside the share link — the "Copy app setup" text IS the link's JSON (pretty-printed). */
function manifestOfLink(url) {
  const i = typeof url === 'string' ? url.indexOf('manifest_json=') : -1;
  if (i < 0) return '';
  try { return JSON.stringify(JSON.parse(decodeURIComponent(url.slice(i + 'manifest_json='.length))), null, 2); } catch { return ''; }
}
/** A refused paste in the device's language, by the server's closed `why` (`detail.code`). */
function pasteWhyText(e, P) {
  const why = e && e.body && e.body.detail && typeof e.body.detail.code === 'string' ? e.body.detail.code : '';
  const code = (/: ([a-z_]{2,64})$/.exec(String((e && e.message) || '')) || [])[1] || '';
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  if (code && own(P.whysWithCode, why)) return tr(P.whysWithCode[why], { code });
  if (own(P.whys, why)) return tr(P.whys[why]);
  return (e && e.message) || tr('Failed');
}
/** The words, endpoints and memory of the numbered paste steps; the steps are DRAWN by the shared renderer
 *  (mounts-dialog.js `wireStepPaste` — this file builds no form control). */
function wirePasteSteps(ctx, { tokenKey, kind, paste: P }) {
  const { made, madeNoTeam, madeAnother, makesAnother, ...plain } = P.words;
  return wireStepPaste(ctx, {
    tokenKey, configPage: P.appPage,
    start: () => mountsApi(CHANNEL_OAUTH_ENDPOINTS.start, { method: 'POST', body: JSON.stringify({ kind, clientPreset: PASTE_CHOICE }) }),   // design 018: the per-person rung, named (never a preset by default)
    callback: (body) => mountsApi(CHANNEL_OAUTH_ENDPOINTS.callback, { method: 'POST', body: JSON.stringify(body) }),
    whyText: (e) => pasteWhyText(e, P), manifestOf: manifestOfLink,
    memory: { recall: () => recallApp(kind, P.appIdShape), save: (facts) => rememberApp(kind, facts), forget: () => forgetApp(kind) },
    words: {
      ...Object.fromEntries(Object.entries(plain).map(([k, v]) => [k, tr(v)])),
      checking: tr('Checking…'), failed: tr('Failed'),
      made: (app) => (app.teamName ? tr(made, { app: app.appName || app.appId, team: app.teamName }) : tr(madeNoTeam, { app: app.appName || app.appId })),
      madeAnother: (prev) => tr(madeAnother, { prev: prev.appName || prev.appId }),
      makesAnother: (app) => tr(makesAnother, { app: app.appName || app.appId }),
    },
  });
}
const pasteOpts = (spec) => (isPasteSpec(spec)
  ? { pastePlaceholder: tr(pasteOf(spec).box.placeholder), pasteSecret: true, pasteHint: tr(pasteOf(spec).box.hint) }
  : { pastePlaceholder: PASTE_PLACEHOLDER });
/** 2.369.214: a design 018 `public` flow lands on this instance's own page (or the relay page shows the code) — its
 *  paste-back words never promise a 127.0.0.1 address; the loopback modes keep theirs. */
const publicPasteHint = (flow, x) => {
  if (!(flow && flow.mode === 'public')) return undefined;
  // lane channel-vendor-one-file: the vendor's own words ride on its paste row (`paste.notes.landed`) — the dialog names no vendor
  const P = pasteOf(x);
  return P && P.notes && P.notes.landed ? tr(P.notes.landed) : tr('The sign-in’s last page says it is done and this dialog finishes by itself — even when you approved in another browser. If that page shows a code instead, or does not load, paste the code or its address here:');
};

/** lane pod-oauth-callback (study 2 B2): a consent that lands on THIS instance (`public`) — its paste-back says when it is
 *  needed, names the address an admin adds to the vendor's app (a vendor refuses a redirect it does not list on its OWN
 *  page — this dialog never hears it) and offers the other road. A paste row (Slack's per-person steps) keeps its own words.
 *  lane gmail-connect-wall (the owner 2026-11-09: «打不开授权页然后就没法继续操作任何东西了» — a greyed button and a fold): THE
 *  LIVE BLOCK's words (src/lib/mounts-dialog.js liveBack): `roadLine` says WHICH road is in play while the person is at the
 *  vendor; a loopback from ANOTHER computer opens its paste box at once (its last page never loads — `needsDialog`: closing
 *  the dialog ends it, said once); the other road (`flow.other`, the consent road's verdict) is a visible button; the
 *  admin's part (the address to list, the console path, what a company preset does not say and where) is a fold titled for
 *  the admin. `rerun(road)` = the same start asking `road` ('loopback' | 'fixed'). */
const routeTrouble = (flow, x, rerun, preset = null) => {
  if (!flow || (isPasteSpec(x) && flow.mode !== 'public')) return {};
  if (isPasteSpec(x) && !flow.road) return { pasteTitle: tr('The sign-in did not come back here by itself?') };
  const provider = signinOf(x);
  const here = onThisMachine();
  const other = flow.other === 'loopback' || flow.other === 'fixed' ? flow.other : null;
  const fixedUri = fixedLoopbackOf(x);
  const otherRoad = other ? {
    label: flow.mode === 'public' ? tr('Sign in the other way: copy the last page’s address back here') : other === 'fixed' ? tr('{provider} refused this address? Sign in again at the fixed address', { provider }) : tr('{provider} refused this address? Sign in again at 127.0.0.1 on any port', { provider }),
    // law 3: a preset that does not say its client's kind — the sentence names both kinds and claims neither
    hint: flow.mode !== 'public' && fixedUri ? tr('This company app’s kind of client is not stated by your admin. A Desktop app client takes 127.0.0.1 on any port; a Web application client takes only the addresses it lists — for this, usually {uri}.', { uri: fixedUri }) : null,
    run: () => rerun(other),
  } : null;
  const admin = (extra) => ({ title: tr('For your admin: {provider} says this address is not allowed?', { provider }), ...extra, notes: [...(preset ? lacksLines(x, preset) : []), ...(extra.notes || [])] });
  if (flow.mode !== 'public') {
    return {
      live: true, needsDialog: !here,
      roadLine: here ? tr('Approve access: the sign-in comes back here by itself.') : tr('After you approve, {provider}’s last page will not load — it points to 127.0.0.1, an address only the VibeSpace machine opens. Copy that page’s whole address from the address bar and paste it here:', { provider }),
      pasteOpen: !here,
      pasteTitle: tr('The sign-in page ended on an address that would not load?'),
      ...(here ? { pasteHint: tr('That happens when VibeSpace runs on another computer: the sign-in sends your browser to that computer’s own address (it starts with 127.0.0.1), which your browser cannot open. Copy the whole address from the address bar and paste it here — VibeSpace finishes the sign-in with it:') } : {}),
      askAdmin: admin(flow.mode === 'fixed' && flow.redirectUri ? { text: tr('Add it to the app’s redirect URLs — for a company app your admin does this:'), value: flow.redirectUri, notes: refusalNotes(x, { preset: !!preset }) } : {}),
      ...(otherRoad ? { otherRoad } : {}),
    };
  }
  // lane oauth-relay-road: WHICH road and WHY, in the person's words — the relay page (one address registered once on the
  // app serves every VibeSpace) or this instance's own address (a person's own app, or a preset that says its app lists it)
  const relay = flow.road === 'relay';
  const host = hostOf(flow.redirectUri);
  return {
    live: true, needsDialog: false,
    roadLine: relay ? tr('It comes back through the relay page {host} and finishes by itself — approve access, then come back to this dialog.', { host }) : tr('It comes back to this VibeSpace’s own address ({host}) and finishes by itself — approve access, then come back to this dialog.', { host }),
    pasteTitle: tr('The sign-in did not come back here by itself?'),
    ...(flow.redirectUri ? { askAdmin: admin({ text: relay ? tr('It is the relay page — add it ONCE to the app’s redirect URLs (for a company app your admin does this), and every VibeSpace signs in through it:') : tr('Add it to the app’s redirect URLs — for a company app your admin does this:'), value: flow.redirectUri, notes: refusalNotes(x, { https: /^https:/.test(String(flow.redirectUri)), preset: !!preset }) }) } : {}),
    ...(otherRoad ? { otherRoad } : {}),
  };
};
/** The kind's FIXED loopback address (the registry row's `redirect.loopback` — Gmail's for a Web client, Lark's), or null. */
const fixedLoopbackOf = (x) => { const row = x && x.integration ? R.rowById(x.integration) : null; return (row && row.redirect && row.redirect.loopback) || null; };
/** lane gmail-connect-wall: BEFORE the press, what a company preset's sign-in will do from this page: a listed address or a
 *  relay page come back by themselves (nothing about pasting is said); a loopback from ANOTHER computer says its last page is
 *  pasted back; a vendor with no loopback and no way back (`none`) says so and names the other way. r2 (law D): the road is
 *  src/consent-road.js `wayOf` over the START's own inputs (the digest's `presets[].wayIn`) and THIS page's origin — the
 *  very verdict the press will take, never one computed for another address. */
const presetWay = (kind, p) => { try { return p && p.wayIn ? CR.wayOf({ kind, origin: location.origin, inputs: p.wayIn }) : null; } catch { return null; } };
function presetWayNotes(presets, { kind = '', sfx = '', on = () => true, provider = '', paste = false } = {}) {
  const here = onThisMachine();
  const out = [];
  presets.forEach((p, i) => {
    const w = presetWay(kind, p);
    if (!w) return;
    const isThis = (vals) => on(vals) && vals[`client${sfx}`] === p.key;
    if (w.road === 'route') out.push({ key: `pwr${i}${sfx}`, type: 'note', value: tr('This company app lists this VibeSpace’s own address: the sign-in comes back here and finishes by itself.'), when: isThis });
    else if (w.road === 'loopback' && !here) out.push({ key: `pwl${i}${sfx}`, type: 'note', value: tr('With this company app the sign-in’s last page will not load — it points to 127.0.0.1. When it stops there, copy that page’s whole address and paste it back into this dialog: the box opens under the button once you press it.'), when: isThis });
    else if (w.road === 'none') out.push({ key: `pwn${i}${sfx}`, type: 'note', value: paste ? tr('This company app has no relay page and does not list this VibeSpace’s address, so its sign-in cannot come back here — your admin can state one in the company preset. Until then, choose “Another way: make your own app”.') : tr('This company app has no relay page and does not list this VibeSpace’s address, so its sign-in cannot come back here — your admin can state one in the company preset.'), when: isThis });
  });
  return out;
}
const hostOf = (u) => { try { return new URL(String(u)).host; } catch { return ''; } };
/** The company preset a dialog's client choice names (its digest entry: `relayPage` etc.), or null. */
const presetIn = (spec, key) => ((spec && spec.presets) || []).find((p) => p.key === key) || null;
/** lane pod-oauth-callback (study 2 B2: the form said feishu while the company's app lives on Lark international): the
 *  option values a company preset NAMES (`facts` — the Lark app's brand), the defaults of the dialog's option fields. */
const presetFacts = (p) => (p && p.facts && typeof p.facts === 'object' ? p.facts : {});
/** …and the address a custom app registers: this instance's route when the consent lands here (an https address and a
 *  browser elsewhere — the kinds digest's `consentRoute`), else the type's registered loopback callback. */
// lane gmail-connect-wall r4 (the tidy's last word): THIS PAGE's id, on every start it sends — the hub keeps it on the sign-in and
// a status answer carries it, so a closing dialog ends what its PAGE started (and needs the dialog) even when an answer never came
const PAGE_REF = (() => { try { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); } catch { return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`; } })();
const onThisMachine = () => { try { return /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(location.hostname) || /\.localhost$/i.test(location.hostname); } catch { return false; } };
const callbackOf = (spec) => (spec.consentRoute && !onThisMachine() ? spec.consentRoute : spec.setup.callbackUrl);

/** A channel route that THROWS (the component's contract: a thrown Error
 *  lands in the dialog's `.cfg-err` / the consent block's status line),
 *  worded by the route's CODE in the device's language (a3 i18n). */
async function capi(url, init = {}) {
  try { return await mountsApi(url, init); }
  catch (e) { const err = new Error(routeErrorText({ code: e.code, error: e.message })); err.code = e.code; throw err; }
}
const post = (url, body) => capi(url, { method: 'POST', body: JSON.stringify(body || {}) });
/** lane gmail-connect-wall r4 (the tidy): a sign-in the hub ENDED, worded HERE by the answer's code (en / zh / ja) — never the
 *  hub's English sentence; a code this client does not know gets the neutral line; a vendor's own refusal stays its words. */
export function endedLine(b) {
  const why = (b && b.flow && b.flow.cancelled) || (b && b.code === 'no-flow' ? 'gone' : null);
  if (why === 'superseded') return tr('A newer sign-in replaced this one.');
  if (why === 'cancelled') return tr('The sign-in was cancelled.');
  if (why === 'timeout') return tr('The sign-in was not finished in time.');
  if (why === 'gone') return tr('This sign-in is no longer running.');
  if (b && b.done && b.ok === false && b.error) return routeErrorText({ code: b.code, error: b.error });
  return tr('The sign-in ended.');
}

// ── names ────────────────────────────────────────────────────────────────
/** The PRODUCT's name: the TYPE's label before its ` / ` twin ("Lark /
 *  飞书" → "Lark", "Gmail" → "Gmail") — the storage
 *  `_oauthProviderNames().product` (the Re-authorize button, the health
 *  line's type tag, the toasts). Read off the registry row the digest names
 *  (`integration`) — never an ACCOUNT's own label (a copy named "Gmail
 *  (copy)" is still a Gmail account); a `kinds[]` entry's label otherwise.
 *  Brand names stay untranslated. */
export function providerOf(x) {
  const row = x && x.integration ? R.rowById(x.integration) : null;
  const label = row ? row.label : (x && x.connectable === undefined ? (x.label || x.kind) : x.kind);
  return String(label || '').split(' / ')[0];
}
/** The SIGN-IN page's brand — the storage `signin` name (`Sign in with
 *  {provider}`, `{provider} authorization`, `Connect {provider}`): the
 *  registry row's `signinName` (Gmail → Google), else the product's name.
 *  Read off the row the digest names (`integration`), never a kind branch. */
export function signinOf(x) {
  const row = x && x.integration ? R.rowById(x.integration) : null;
  return (row && row.signinName) || providerOf(x);
}
/** The name an account carries: its label, and the login the token names
 *  (an e-mail, a tenant user) beside it when known — "Gmail · me@example.com";
 *  a label-only account of a kind holding several is numbered in record
 *  order. The built-in row's login is this instance, never a named user. */
export function accountName(a, siblings = 1, n = 1) {
  const label = String(a.label || a.id);
  const user = a.auth && !a.auth.self && a.auth.user ? String(a.auth.user) : '';
  if (user) return accountTitle(a);
  return siblings > 1 ? tr('{label} account {n}', { label, n }) : label;
}
/** The card's client chip: `Preset: {label}` / `Custom client` (null = none). */
export function clientChipText(a) {
  const key = a && a.credentialKey;
  if (!key) return null;
  if (key === 'custom' || key === 'own') return tr('Custom client');
  const k = String(key).replace(/^cluster:/, '');
  const p = (a.presets || []).find((x) => x.key === k);
  return tr('Preset: {name}', { name: (p && p.label) || a.credentialLabel || k });
}

// ── field specs (rendered by the component, never here) ─────────────────
/** A registry field label as the custom client's input label. */
function customLabel(label) {
  switch (label) {
    case 'App ID': return tr('Custom App ID');
    case 'App Secret': return tr('Custom App Secret');
    case 'OAuth client ID': return tr('Custom OAuth client ID');
    case 'OAuth client secret': return tr('Custom OAuth client secret');
    default: return tr('Custom {field}', { field: tr(label) });
  }
}
/** The account's current select value (`<presetKey>` | `custom`); a legacy
 *  account with no key shows the first preset (what it resolves to). */
export function clientValueOf(a, presets = (a && a.presets) || []) {
  const key = a && a.credentialKey;
  if (!key && isPasteSpec(a)) return PASTE_CHOICE;   // design 018: a key-less Slack account is the per-person app
  if (key === 'custom' || key === 'own') return 'custom';
  if (key && String(key).startsWith('cluster:')) return String(key).slice('cluster:'.length);
  return (presets[0] && presets[0].key) || 'custom';
}
/** What a spec needs from the digest: an adapter row or a `kinds[]` entry
 *  (the setup block lives on the kind). */
function specOf(x, kinds) {
  const k = (kinds || []).find((y) => y.kind === x.kind) || {};
  return { kind: x.kind, integration: x.integration || k.integration || null, label: x.label || k.label || x.kind, presets: x.presets || k.presets || [], clientHint: x.clientHint || k.clientHint || null, clientFields: x.clientFields || k.clientFields || null, setup: k.setup || x.setup || null, optionsSchema: x.optionsSchema || k.optionsSchema || [], mountClients: x.mountClients || k.mountClients || [], consentRoute: x.consentRoute || k.consentRoute || null, relayPages: x.relayPages || k.relayPages || [], oauthSetup: x.oauthSetup || k.oauthSetup || null };
}
/** The select value of a storage mount's client (`mount:<mountId>`). */
const MOUNT_PREFIX = 'mount:';
const mountOf = (v) => (typeof v === 'string' && v.startsWith(MOUNT_PREFIX) ? v.slice(MOUNT_PREFIX.length) : null);
/** The storage mounts whose own client an account of `kind` may borrow
 *  (the owner-only list route — no secret, only the id's prefix). A failed
 *  read offers none and says why in the console; the dialog still opens. */
export async function mountClientsOf(kind) {
  const r = await fetchJson(`/api/channels/oauth/mount-clients?kind=${enc(kind)}`);
  if (!r || r.error || !Array.isArray(r.clients)) { if (r && r.error) console.warn('[channels] storage mount clients unavailable:', r.error); return []; }
  return r.clients;
}
/** One storage mount's client as an option label — its name, the id's
 *  prefix, and the mailbox it serves when the mount knows it. */
function mountOptionLabel(m) {
  const client = String(m.clientIdPrefix || '');
  return m.email
    ? tr('From storage: {name} (custom client {client}…, {email})', { name: m.name, client, email: m.email })
    : tr('From storage: {name} (custom client {client}…)', { name: m.name, client });
}
/** THE `OAuth client` FIELD + its custom inputs (+ the setup copy row). */
function clientFieldSpecs(spec, { sfx = '', when = null, value, custom = null, secretType = 'password', hint, secretHint, stepped = false } = {}) {
  if (isPasteSpec(spec)) return workspaceClientSpecs(spec, { sfx, when, value, custom, secretType, stepped });   // design 018
  const presets = spec.presets || [];
  const mounts = spec.mountClients || [];
  const options = presets.map((p) => [p.key, tr('Preset: {name}', { name: p.label })]);
  const v = value === undefined ? ((presets[0] && presets[0].key) || 'custom') : value;
  // a preset the cluster no longer provides stays visible — BY NAME — on the account that holds it
  if (v !== 'custom' && !mountOf(v) && !presets.some((p) => p.key === v)) options.push([v, tr('Preset: {name} (no longer provided)', { name: v })]);
  // 2.369.195: a storage mount's own client of this vendor, copied server-side when chosen
  for (const m of mounts) options.push([MOUNT_PREFIX + m.mountId, mountOptionLabel(m)]);
  options.push(['custom', tr('Custom (own client id/secret)')]);
  const on = when || (() => true);
  const isCustom = (vals) => on(vals) && vals[`client${sfx}`] === 'custom';
  const isMount = (vals) => on(vals) && !!mountOf(vals[`client${sfx}`]);
  const cf = spec.clientFields || {};
  const out = [{ key: `client${sfx}`, label: tr('OAuth client'), type: 'select', options, value: v, when: when || undefined, hint: hint !== undefined ? hint : (spec.clientHint ? tr(spec.clientHint) : undefined) }];
  if (cf.id) out.push({ key: `cid${sfx}`, label: customLabel(cf.id.label), placeholder: cf.id.placeholder || '', value: (custom && custom.appId) || '', when: isCustom, hint: cf.id.help ? tr(cf.id.help) : undefined });
  if (cf.secret) out.push({ key: `csec${sfx}`, label: customLabel(cf.secret.label), type: secretType, value: (custom && custom.appSecret) || '', held: !!(custom && custom.held && !custom.appSecret), when: isCustom, hint: secretHint !== undefined ? secretHint : (cf.secret.help ? tr(cf.secret.help) : undefined) });
  if (mounts.length) out.push({ key: `mnote${sfx}`, type: 'note', value: tr('The server copies this storage mount’s client id and secret onto the account — the secret never passes through this page. The account then signs in under that client.'), when: isMount });
  // lane cluster-presets (P3): an instance with NO company client says so — the select
  // holding only "Custom" read as a broken list; the user is told who can add one
  if (!presets.length) out.push({ key: `npnote${sfx}`, type: 'note', value: tr('No {name} app is set up on this instance yet — use your own app’s ID and secret.', { name: signinOf(spec) }), when: when || undefined });
  // addendum 1 (the owner 2026-10-22: «github 那个 url 不能加到我们公司的 lark 和 slack app 默认配置里»): a COMPANY preset's setup
  // names only ITS relay page (its own relayUrl › the fleet's — the digest's `relayPage`) or says it has none yet;
  // the public page is never offered for it
  presets.forEach((p, i) => {
    if (!p.relayPage) return;
    const isThis = (vals) => on(vals) && vals[`client${sfx}`] === p.key;
    out.push({ key: `prp${i}${sfx}`, label: tr('This company app’s redirect URL — its relay page, registered once by your admin'), type: 'copy', value: p.relayPage, when: isThis });
  });
  // lane gmail-connect-wall: what the preset's sign-in will do from THIS page, said before the press (presetWayNotes)
  out.push(...presetWayNotes(presets, { kind: spec.kind, sfx, on, provider: signinOf(spec) }));
  // lane oauth-relay-road (the owner 2026-10-22: one registered address per app, never one per instance): the RELAY PAGES
  // the app registers ONCE — the fleet's and the public page — in place of an address per instance; the type's own
  // callback only where no relay page serves it
  const relays = ridesRelay(spec) ? spec.relayPages.filter((r) => r && r.url) : [];
  // the callback note is a hint line; the console's prerequisites are a checklist under one line (lane ui-controls-and-bugs:
  // channels-accounts-8 — mounts-dialog.js draws `prereqs`)
  const setupHint = spec.setup && spec.setup.callbackNote ? [tr(spec.setup.callbackNote)] : [];
  const prereqs = spec.setup ? (spec.setup.prerequisites || []).map((p) => tr(p)) : [];
  if (relays.length) {
    relays.forEach((r, i) => out.push({ key: `rp${i}${sfx}`, label: relayLabel(r, relays.length), type: 'copy', value: r.url, when: isCustom, ...(i === relays.length - 1 && setupHint.length ? { hint: setupHint } : {}), ...(i === relays.length - 1 && prereqs.length ? { prereqs } : {}) }));
  } else if (spec.setup && spec.setup.callbackUrl) {
    out.push({ key: `cb${sfx}`, label: tr('Callback URL (register it on your app first)'), type: 'copy', value: callbackOf(spec), when: isCustom, hint: setupHint, prereqs });
  }
  out.push(...setupFolds(spec, { sfx, on, isOwn: (vals) => isCustom(vals) || isMount(vals) }));
  return out;
}
/** lane oauth-setup-instructions (the owner 2026-10-23: a self-hoster met the redirect URIs only after a refusal): THE SETUP
 *  CARD, folded, BEFORE the first attempt — one for a person's own app (Custom, a borrowed storage client) and one per
 *  company preset (its relay page or this instance's own address; never the public page). Label-less node rows. */
function setupFolds(spec, { sfx = '', on = () => true, isOwn }) {
  const out = [];
  const own = setupFold(spec);
  if (own) out.push({ key: `setup${sfx}`, type: 'node', node: own, when: isOwn });
  (spec.presets || []).forEach((p, i) => {
    const f = setupFold(spec, { preset: p });
    if (f) out.push({ key: `psetup${i}${sfx}`, type: 'node', node: f, when: (vals) => on(vals) && vals[`client${sfx}`] === p.key });
  });
  return out;
}
/** lane oauth-relay-road: does a sign-in started from THIS page ride a relay page — the server's own verdict
 *  (consentRoad over this page's origin, each relay page in the server's order, the instance's https base read off the
 *  digest's `consentRoute`)? A page no relay sends back (a public https name through the public page, a public http
 *  name) shows the road it really takes: the instance's route, else the type's loopback callback. */
function ridesRelay(spec) {
  const pages = Array.isArray(spec.relayPages) ? spec.relayPages.filter((r) => r && r.url) : [];
  if (!pages.length) return false;
  let origin = '';
  try { origin = location.origin; } catch { return false; }
  const cut = spec.consentRoute ? spec.consentRoute.lastIndexOf(CR.CALLBACK_BASE) : -1;
  const base = cut > 0 ? spec.consentRoute.slice(0, cut) : '';
  return pages.some((p) => CR.consentRoad({ kind: spec.kind, publicUrl: base, origin, relayUrl: p.url, relayFleet: p.who === 'fleet' }).road === 'relay');
}
/** lane oauth-relay-road: a relay page's line on a person's OWN app — the fleet's (this pod's VibeSpaces), the project's
 *  public page (addendum 1: offered only here, as optional — for a VibeSpace with no https address), another page. */
const relayLabel = (r, n) => (r.who === 'fleet' ? tr('Redirect URL for this fleet’s VibeSpaces — register it once on your app')
  : r.url === CR.RELAY_DEFAULT ? tr('A public relay page you may register if this VibeSpace has no https address')
  : n > 1 ? tr('Redirect URL for every other VibeSpace — register it once too')
    : tr('Redirect URL — register it once on your app (every VibeSpace signs in through it)'));
/** design 018: THE SLACK APP FIELD — a workspace app first (each company preset, then the person's own workspace app by
 *  Client ID + Secret: members only press Allow), the per-person app last ("Another way": the setup-token steps, drawn
 *  by the Connect dialog itself when `stepped`, one note per step elsewhere). Default: the first preset, else the
 *  per-person app — a local instance looks exactly as before. */
function workspaceClientSpecs(spec, { sfx = '', when = null, value, custom = null, secretType = 'password', stepped = false } = {}) {
  const P = pasteOf(spec);
  const presets = spec.presets || [];
  const v = value === undefined ? ((presets[0] && presets[0].key) || PASTE_CHOICE) : value;
  const options = presets.map((p) => [p.key, tr('Workspace app: {name}', { name: p.label })]);
  if (v !== 'custom' && v !== PASTE_CHOICE && !presets.some((p) => p.key === v)) options.push([v, tr('Workspace app: {name} (no longer provided)', { name: v })]);
  options.push(['custom', tr('Your workspace app (Client ID + Secret)')], [PASTE_CHOICE, tr('Another way: make your own app')]);
  const on = when || (() => true);
  const isCustom = (vals) => on(vals) && vals[`client${sfx}`] === 'custom';
  const isPaste = (vals) => on(vals) && vals[`client${sfx}`] === PASTE_CHOICE;
  const isApp = (vals) => on(vals) && vals[`client${sfx}`] !== PASTE_CHOICE;
  const cf = spec.clientFields || {};
  const out = [{ key: `client${sfx}`, label: tr(P.fieldLabel), type: 'select', options, value: v, when: when || undefined, hint: spec.clientHint ? tr(spec.clientHint) : undefined }];
  if (cf.id) out.push({ key: `cid${sfx}`, label: customLabel(cf.id.label), placeholder: cf.id.placeholder || '', value: (custom && custom.appId) || '', when: isCustom, hint: cf.id.help ? tr(cf.id.help) : undefined });
  if (cf.secret) out.push({ key: `csec${sfx}`, label: customLabel(cf.secret.label), type: secretType, value: (custom && custom.appSecret) || '', held: !!(custom && custom.held && !custom.appSecret), when: isCustom, hint: cf.secret.help ? tr(cf.secret.help) : undefined });
  out.push({ key: `wnote${sfx}`, type: 'note', value: tr(P.notes.custom), when: isCustom });
  // r2 (law E1): a company app with no way back here (its road `none`) is not told «press Connect, then Allow» — one truth per state
  const noWay = new Set(presets.filter((p) => (presetWay(spec.kind, p) || {}).road === 'none').map((p) => p.key));
  if (presets.length) out.push({ key: `wpnote${sfx}`, type: 'note', value: tr(P.notes.preset), when: (vals) => isApp(vals) && !isCustom(vals) && !noWay.has(vals[`client${sfx}`]) });
  out.push(...presetWayNotes(presets, { kind: spec.kind, sfx, on, provider: signinOf(spec), paste: true }));   // lane gmail-connect-wall (R3): a company app with no way back says so before the press
  if (value === PASTE_CHOICE) out.push({ key: `swnote${sfx}`, type: 'note', value: tr(P.notes.switchBack), when: isApp });
  if (!stepped) out.push(...pasteSteps(spec).map((s, i) => ({ key: `pnote${i}${sfx}`, type: 'note', value: s, when: isPaste })));
  out.push(...setupFolds(spec, { sfx, on, isOwn: isCustom }));   // lane oauth-setup-instructions: a workspace app's setup card
  return out;
}
/** The client choice a set of values names, in the route's spelling. */
function choiceBody(vals, sfx = '') {
  const c = vals[`client${sfx}`];
  if (mountOf(c)) return { fromMount: mountOf(c) };
  if (c === 'custom') return { clientPreset: 'custom', clientId: vals[`cid${sfx}`] || '', clientSecret: vals[`csec${sfx}`] || '' };
  return c ? { clientPreset: c } : {};   // design 018: `paste` rides as its own spelling
}
/** Does the chosen client differ from the account's own? (a same-id custom
 *  client with a new secret is the SAME client — its secret is replaced in place) */
function switchesClient(a, vals, sfx = '', presets) {
  const cur = clientValueOf(a, presets);   // design 018: a Slack account switches between its app and the per-person paste
  const next = vals[`client${sfx}`];
  if (next !== cur) return true;
  if (next === 'custom') return String(vals[`cid${sfx}`] || '') !== String((a.customClient && a.customClient.appId) || '');
  return false;
}
/** An option the adapter declares as used only for certain values of a
 *  sibling (`usedWhen: {scope: ['query']}` — Gmail's query under the
 *  "A search query" mailbox): shown only then, and restored to its default
 *  when hidden (2026-09-26), so a stale value never outranks the choice. */
export function optionInUse(o, vals, sfx = '') {
  const w = o && o.usedWhen && typeof o.usedWhen === 'object' ? o.usedWhen : null;
  if (!w) return true;
  return Object.entries(w).every(([k, allowed]) => (Array.isArray(allowed) ? allowed : [allowed]).includes(vals[`opt${sfx}:${k}`]));
}
/** `only` = the first N options (the FILTER the connect and re-authorize
 *  dialogs show); `only: 1` also brings along every option that is USED
 *  only for a value of that first one (Gmail's labels / query under its
 *  mailbox scope), so choosing "These labels" at connect can name them. */
function sliceOptions(schema, only) {
  const list = schema || [];
  if (only == null) return list;
  // lane oauth-setup-instructions: + an option read at each sign-in (`signIn` — Gmail's OAuth client type decides the address
  // Google is asked for, so the Connect / Re-authorize forms ask it before the sign-in starts)
  if (only === 1 && list[0]) return list.filter((o, i) => i === 0 || o.signIn === true || (o.usedWhen && Object.prototype.hasOwnProperty.call(o.usedWhen, list[0].key)));
  return list.slice(0, only);
}
/** The type's DECLARED options as fields (`only` = the first N: the filter).
 *  A `choices` option's words are its declared `choiceLabels` (keys, worded
 *  here — 2026-09-26: Gmail's mailbox scope), never the raw value. */
function optionFieldSpecs(schema, { sfx = '', when = null, values = {}, only = null, presets = [] } = {}) {
  // lane gmail-connect-wall (law 3): an option a company preset's ADMIN states (`presetFact` — Gmail's OAuth client type) is
  // not asked while the client is a company preset; a value the preset states is one read-only line instead
  const presetOn = (vals) => presets.some((p) => p && p.key === vals[`client${sfx}`]);
  const out = [];
  for (const o of sliceOptions(schema, only)) {
    const f = optionFieldSpec(o, { sfx, when, values });
    if (!o.presetFact) { out.push(f); continue; }
    const base = f.when;
    out.push({ ...f, when: (vals) => (!base || base(vals)) && !presetOn(vals) });
    presets.forEach((p, i) => {
      const said = presetFacts(p)[o.key];
      if (!said || !(Array.isArray(o.choices) && o.choices.includes(said))) return;
      out.push({ key: `pf${i}${sfx}:${o.key}`, type: 'note', value: tr('{label}: {value} — your admin states it in the company preset.', { label: o.label ? tr(o.label) : o.key, value: o.choiceLabels && o.choiceLabels[said] ? tr(o.choiceLabels[said]) : said }), when: (vals) => (!when || when(vals)) && vals[`client${sfx}`] === p.key });
    });
  }
  return out;
}
function optionFieldSpec(o, { sfx = '', when = null, values = {} } = {}) {
  return {
    key: `opt${sfx}:${o.key}`, label: o.label ? tr(o.label) : o.key,
    type: Array.isArray(o.choices) && o.choices.length ? 'select' : 'text',
    options: Array.isArray(o.choices) ? o.choices.map((c) => [c, o.choiceLabels && o.choiceLabels[c] ? tr(o.choiceLabels[c]) : c]) : undefined,
    placeholder: o.placeholder || String(o.default || ''),
    value: values && values[o.key] !== undefined ? String(values[o.key]) : String(o.default || ''),
    when: (when || o.usedWhen) ? ((vals) => (!when || when(vals)) && optionInUse(o, vals, sfx)) : undefined, hint: o.help ? tr(o.help) : undefined,
  };
}
function optionValues(vals, schema, sfx = '', only = null) {
  const out = {};
  for (const o of sliceOptions(schema, only)) { const v = vals[`opt${sfx}:${o.key}`]; if (v !== undefined) out[o.key] = optionInUse(o, vals, sfx) ? v : ''; }
  return out;
}
function changedOptions(vals, schema, current = {}, only = null) {
  const out = {};
  for (const o of sliceOptions(schema, only)) {
    // a field hidden by its sibling's value is RESTORED to its default ('')
    const v = vals[`opt:${o.key}`] === undefined ? undefined : (optionInUse(o, vals) ? vals[`opt:${o.key}`] : String(o.default || ''));
    const was = current[o.key] !== undefined ? String(current[o.key]) : String(o.default || '');
    if (v !== undefined && v !== was) out[o.key] = v === String(o.default || '') && !optionInUse(o, vals) ? '' : v;
  }
  return out;
}
/** The push exclusivity DECLARATION (the Push… dialog's three words). */
function pushClaimSpec(value) {
  return { key: 'push', label: tr('Exclusivity declaration'), type: 'select', value: value || 'unknown', options: pushClaimOptions(tr) };   // the ONE list (src/lib/value-words.js)
}
/** A consent flow's refusal as the block's status sentence (a busy fixed port). */
/** THE NARROWING RETRIES (owner ruling 2026-09-28; lane lark-search-poll, owner decision 5 — "one scope dropped per
 *  retry, each a click naming the scope"): a flow whose consent names OPTIONAL scopes offers the person a retry without
 *  the NEXT group (the vendor refused the consent on its own page — Lark 20027) — `scopes` = what THIS press drops,
 *  `dropped` = what earlier presses dropped; `run()` → `{url, next}` (the new consent URL and the following retry, or
 *  null once every optional scope is gone). A server predating the groups (no `nextNarrow`) offers the one retry. */
function narrowOf(flow, run) {
  if (!flow) return null;
  const legacy = !Array.isArray(flow.groups) || !flow.groups.length;
  const scopes = legacy ? (flow.narrowed ? [] : (Array.isArray(flow.optional) ? flow.optional : [])) : (Array.isArray(flow.nextNarrow) ? flow.nextNarrow : []);
  // lane lark-consent-chain ADDENDUM 1: only where the vendor CAN refuse (the built-in floor was asked, or the app's own list
  // lacks what this press drops) — a consent asking what the app enabled draws no row
  const v = narrowRowVerdict(flow, scopes);
  if (!scopes.length || !v.show) return null;
  return {
    from: v.from, floorWhy: v.why,
    scopes: scopes.slice(), dropped: Array.isArray(flow.narrowed) ? flow.narrowed.slice() : [],
    run: async () => { const x = await run(); const url = x && x.flow && x.flow.consentUrl; if (!url) throw new Error(tr('Failed')); return { url, next: narrowOf(x.flow, run) }; },
  };
}
function flowNotice(flow) {
  if (!flow || !flow.refusal) return null;
  return flow.refusal.code === 'port-busy'
    ? tr('Another VibeSpace or tool holds port {port} — finish or cancel it there, or paste the redirect URL back here.', { port: flow.port })
    : (flow.refusal.message || flow.refusal.code || tr('refused'));
}
/** Watch ONE account's row on `channels-updated` for the end of a consent
 *  that began at `base` (the row's `lastAuthAt` when it started): the
 *  engine stamps `lastAuthAt` when a consent LANDS (success or failure), so
 *  a changed stamp is the answer — `{token}` when it landed, `{fail}`
 *  with the refusal otherwise. No fetch: the broadcast IS the computation.
 *  lane lark-signin-dialog: the LANDING ends the dialog (channel-caps
 *  `consentEndOf`), never `auth.state` — the pass after the landing decides
 *  the account's health (the card's), and waiting on it kept the owner's
 *  dialog open 77 s after his consent landed. */
function authWatcher(app, id, base) {
  let answer = {};
  const judge = (row) => {
    const end = consentEndOf(row, base);
    if (!end) return;
    answer = end.fail ? { fail: tr('The consent flow ended: {error}', { error: end.fail }) } : { token: id, running: false, user: end.user };
  };
  const on = (msg) => {
    if (!msg || msg.type !== 'channels-updated' || !msg.digest) return;
    judge((msg.digest.adapters || []).find((x) => x.id === id));
  };
  // lane lark-refresh-stall r2 (acceptance r1): a landing broadcast sent while the socket was DOWN never arrives — the dialog
  // waited for the next channels-updated; on every reconnect the account's row is read ONCE (the window's accounts scope —
  // never the panel's first read)
  const onState = (up) => {
    if (!up || answer.token || answer.fail) return;
    fetchJson('/api/channels?scope=accounts').then((d) => { if (d && Array.isArray(d.adapters)) judge(d.adapters.find((x) => x.id === id)); }).catch(() => {});
  };
  const unsub = app.ws.onGlobal(on);
  if (typeof app.ws.onStateChange === 'function') app.ws.onStateChange(onState);
  let live = true;   // r3: `off()` runs once, whoever calls it first (the finish, a re-start, the dialog's close)
  return { state: () => answer, off: () => { if (!live) return; live = false; try { if (typeof unsub === 'function') unsub(); else app.ws.offGlobal(on); } catch {} try { if (typeof app.ws.offStateChange === 'function') app.ws.offStateChange(onState); } catch {} } };
}

// ── CONNECT AN ACCOUNT (§2.5, §8.1 #11: type-first, one dialog for every type) ──
/** The panel's one entry: `Connect an account`. The record is created by
 *  Connect from a finished sign-in — a dialog closed half-way leaves nothing. */
export async function showConnectAccountDialog(app, kinds, { kind = null, flowId: askedFlow = null, conversation = null } = {}) {
  const found = (kinds || []).filter((k) => k && k.kind);
  if (!found.length) { showToast(tr('No account type can be connected on this instance'), { type: 'error' }); return null; }
  // each type's borrowable storage clients, read BEFORE the dialog draws (this file builds no option itself)
  const lent = await Promise.all(found.map((k) => mountClientsOf(k.kind)));
  const list = found.map((k, i) => ({ ...k, mountClients: lent[i] }));
  const is = (kind) => (v) => v.type === kind;
  const fields = [
    { key: 'type', label: tr('Type'), type: 'select', options: list.map((k) => [k.kind, k.label || k.kind]), ...(kind && list.some((k) => k.kind === kind) ? { value: kind } : {}) },   // lane pod-oauth-callback: the chat's «Connect <type>» opens on its type
    { key: 'name', label: tr('Name'), placeholder: tr('blank = the name the sign-in reports') },
  ];
  // B-e630: the conversation's may-use facts, read ONCE for the whole dialog (every browser-sign-in type shares it)
  let factsP = null; const mayUseFacts = () => factsP || (factsP = fetchJson('/api/may-use/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: String(conversation.sessionKey), ...(conversation.webuiId ? { webuiId: String(conversation.webuiId) } : {}) }) }));
  for (const k of list) {
    const sfx = `.${k.kind}`;
    if (k.browserSignIn && conversation && conversation.sessionKey) fields.push({ key: `bsi${sfx}`, type: 'node', node: browserSignInNode(app, k, conversation, mayUseFacts), when: is(k.kind) });   // B-e630: before the sign-in it can stand for
    fields.push(...clientFieldSpecs(specOf(k, list), { sfx, when: is(k.kind), stepped: true }));
    const viaPaste = (v) => isPasteSpec(k) && v[`client${sfx}`] === PASTE_CHOICE;   // design 018: the per-person steps own `pflow`
    fields.push({ key: `flow${sfx}`, label: tr('{provider} authorization', { provider: signinOf(k) }), type: 'hidden', when: (v) => is(k.kind)(v) && !viaPaste(v) });
    if (isPasteSpec(k)) fields.push({ key: `pflow${sfx}`, label: tr('{provider} authorization', { provider: signinOf(k) }), type: 'hidden', when: (v) => is(k.kind)(v) && viaPaste(v) });
    fields.push(...optionFieldSpecs(k.optionsSchema, { sfx, when: is(k.kind), only: 1, values: presetFacts((k.presets || [])[0]), presets: k.presets || [] }));
  }
  const steppers = new Map();   // kind -> the paste type's numbered steps (design 017)
  // lane gmail-connect-wall (R5): the sign-in each type's block shows — a close ends ONLY one that cannot finish without this
  // dialog (a loopback from another computer: its paste box is here), said once; one that comes back by itself keeps
  // running, and the next dialog shows it
  const shownFlows = new Map();   // kind -> {flowId, needsDialog, provider}
  // r4 (acceptance r3, THE LAW: closing the dialog is an act): each type's consent block's close hook — closed FIRST, so no
  // answer that lands later opens a page or is registered here (a press in flight: wireOAuthConnect's strayEnd)
  const blocks = [];
  const endNeedingDialog = () => {
    for (const b of blocks) b.close();
    for (const s of shownFlows.values()) {
      if (!s.needsDialog || !s.flowId) continue;
      post(CHANNEL_OAUTH_ENDPOINTS.cancel, { flowId: s.flowId }).then((x) => { if (x && x.cancelled) showToast(tr('The {provider} sign-in was ended: it needed this dialog to finish.', { provider: s.provider })); }).catch(() => { /* already ended */ });
    }
    shownFlows.clear();
  };
  // one subject: one account being connected
  const ctx = mountsDialog(tr('Connect an account'), fields, tr('Connect'), async (v, { close }) => {
    const k = list.find((x) => x.kind === v.type) || list[0];
    const sfx = `.${k.kind}`;
    const steps = isPasteSpec(k) && v[`client${sfx}`] === PASTE_CHOICE ? (steppers.get(k.kind) || null) : null;
    const flowId = steps ? await steps.connectFlow() : (v[`flow${sfx}`] || null);
    if (!flowId) throw new Error(tr('Sign in first — press “Connect {label}” above.', { label: signinOf(k) }));
    const r = await post(`/api/channels/adapters/${enc(k.kind)}/connect`, { flowId, name: v.name || undefined, options: optionValues(v, k.optionsSchema, sfx, 1), ...choiceBody(v, sfx) });
    if (steps) steps.connected();
    close();
    const connected = r && r.adapter ? accountName(r.adapter) : (v.name || k.label);
    showToast(tr('{name} connected', { name: connected }));
    joinedToast(r, connected);
  }, { id: 'chan-account-connect', onClose: () => endNeedingDialog() });
  ctx.body.dataset.chanDialog = 'connect';
  // lane pod-oauth-callback: choosing a company preset that names an option's value (the Lark app's brand) sets it
  for (const k of list) {
    const sel = ctx.inputs[`client.${k.kind}`];
    if (sel) sel.addEventListener('change', () => { const p = (k.presets || []).find((x) => x.key === sel.value); for (const [key, v] of Object.entries(presetFacts(p))) { const o = ctx.inputs[`opt.${k.kind}:${key}`]; if (o && [...(o.options || [])].some((x) => x.value === v)) o.value = v; } });
  }
  for (const k of list) {
    const sfx = `.${k.kind}`, held = (key) => (ctx.inputs[`${key}${sfx}`] || {}).value || '', drawn = held('client');   // the app as the form was drawn with
    if (isPasteSpec(k)) { const s = wirePasteSteps(ctx, { tokenKey: `pflow${sfx}`, kind: k.kind, paste: pasteOf(k) }); if (s) steppers.set(k.kind, s); }   // design 017; design 018: the workspace app's Connect is wired below too
    let flowId = null;
    // lane pod-oauth-callback: a consent landing here carries its other road — the same start, asking that road (lane
    // gmail-connect-wall: `flow.other` — the copy-the-address way, or a company preset's other loopback)
    const block = (r, body) => ({ flowId: r.flowId || (r.flow && r.flow.flowId) || null, url: r.url || (r.flow && r.flow.consentUrl), notice: flowNotice(r.flow), pasteHint: publicPasteHint(r.flow, k), narrow: narrowOf(r.flow, () => post(CHANNEL_OAUTH_ENDPOINTS.narrow, { flowId })), superseded: r.superseded || 0,
      ...routeTrouble(r.flow, k, async (road) => { const r2 = await post(CHANNEL_OAUTH_ENDPOINTS.start, { ...body, road }); return block(r2, body); }, presetIn(k, body.clientPreset)) });   // r3: the flow id follows the press ON SCREEN (onFlow)
    // a storage mount's client is named by its id ALONE — a stale hidden custom id/secret never rides beside it
    const extraOf0 = () => (!ctx.inputs[`client${sfx}`] ? { options: optionValues(Object.fromEntries(Object.entries(ctx.inputs).map(([key, x]) => [key, x.value])), k.optionsSchema, sfx, 1) } : { ...(mountOf(ctx.inputs[`client${sfx}`].value) ? { fromMount: mountOf(ctx.inputs[`client${sfx}`].value), clientId: undefined, clientSecret: undefined } : { clientPreset: ctx.inputs[`client${sfx}`].value }), options: optionValues(Object.fromEntries(Object.entries(ctx.inputs).map(([key, e]) => [key, e.value])), k.optionsSchema, sfx, 1) });
    const extraOf = () => ({ ...(extraOf0() || {}), ref: PAGE_REF });   // r4: every start names this page
    // the body a press sends (wireOAuthConnect's own spelling): a custom app's id + secret, else the chosen client
    const bodyNow = () => { const b = { backend: k.kind }; const cid = ctx.inputs[`cid${sfx}`]; if (cid && cid.value) { b.clientId = cid.value; b.clientSecret = (ctx.inputs[`csec${sfx}`] || {}).value || ''; } return Object.assign(b, extraOf() || {}); };
    const hook = wireOAuthConnect(ctx, {
      tokenKey: `flow${sfx}`, backend: k.kind, label: tr('Connect {label}', { label: signinOf(k) }),
      clientIdKey: `cid${sfx}`, clientSecretKey: `csec${sfx}`, provider: signinOf(k), ...pasteOpts(k),
      extra: extraOf,
      // lane gmail-connect-wall (law 2): never a dead end — the button opens the sign-in AGAIN (the hub replaces the earlier
      // one, said once), Cancel is one press, a sign-in that comes back by itself is SHOWN by a reopened dialog
      live: {
        again: tr('Open the {provider} sign-in again', { provider: signinOf(k) }),
        cancel: (id) => post(CHANNEL_OAUTH_ENDPOINTS.cancel, { flowId: id || flowId }),
        onFlow: (r) => { flowId = r.flowId || flowId; shownFlows.set(k.kind, { flowId, needsDialog: !!r.needsDialog, provider: signinOf(k) }); },
        // r4 (the tidy's last word): at the close (and when a press fails after it) — the sign-in of this kind that runs, if THIS
        // PAGE started it (its `ref`) and it needs the dialog (a loopback from another computer), is ended: whichever act started
        // it, whether or not its answer ever came. Another tab's sign-in is never touched.
        sweep: async () => {
          let st = null;
          try { st = await capi(`${CHANNEL_OAUTH_ENDPOINTS.status}?kind=${enc(k.kind)}`); } catch { return; }
          if (!st || !st.running || st.ref !== PAGE_REF || !st.flow || st.flow.mode === 'public' || onThisMachine()) return;
          try { const x = await post(CHANNEL_OAUTH_ENDPOINTS.cancel, { flowId: st.flowId }); if (x && x.cancelled) showToast(tr('The {provider} sign-in was ended: it needed this dialog to finish.', { provider: signinOf(k) })); } catch { /* it ends at its own time */ }
        },
        // r2 (law C): after a press that failed — the sign-in of this kind that still runs (any road), or null
        afterFail: async () => {
          let st = null;
          try { st = await capi(`${CHANNEL_OAUTH_ENDPOINTS.status}?kind=${enc(k.kind)}`); } catch { return null; }
          if (!st || !st.flow || !st.running) return null;
          return block({ flowId: st.flowId, flow: st.flow }, bodyNow());
        },
        attach: async () => {
          let st = null;
          // B-8edd: a For-you item's «Finish connecting» names ITS sign-in — shown when it still waits, else the type's newest
          if (askedFlow && k.kind === kind) { try { st = await capi(`${CHANNEL_OAUTH_ENDPOINTS.status}?flowId=${enc(askedFlow)}`); } catch { st = null; } }
          if (!st) { try { st = await capi(`${CHANNEL_OAUTH_ENDPOINTS.status}?kind=${enc(k.kind)}`); } catch { return null; } }
          // r4 (the tidy): a reopened dialog shows WHAT THE HUB RUNS for the kind — a sign-in that comes back by itself (R5) or one
          // another open dialog of this browser started (its paste box works here too); a close ends a loopback before this reads
          if (!st || !st.flow || !(st.running || (st.done && st.ok))) return null;
          const sel = ctx.inputs[`client${sfx}`];
          const key = String(st.credentialKey || '').startsWith('cluster:') ? String(st.credentialKey).slice('cluster:'.length) : null;
          // another app picked, or one typed, since the form was drawn: that stands, a sign-in under any other one is not laid over it, and Connect starts its own (row B-b4ff)
          const now = held('client'); if (key !== now && (now !== drawn || held('cid') || held('csec'))) return null;
          if (sel && key && [...sel.options].some((o) => o.value === key)) { sel.value = key; sel.dispatchEvent(new Event('change')); }
          if (st.done && st.ok) { flowId = st.flowId; return { token: st.token, user: st.user || null }; }
          return block({ flowId: st.flowId, flow: st.flow }, bodyNow());
        },
      },
      endpoints: {
        start: async (body) => {
          const r = await post(CHANNEL_OAUTH_ENDPOINTS.start, body); return block(r, body);
        },
        // r4 (found by test-consent-road ⑭'s seeded driver): a sign-in the hub ENDED (replaced by a press in another dialog,
        // cancelled elsewhere, past its time) answers with its error — the poll must READ it (the block ends, its line said),
        // never have it thrown and swallowed (the block kept a dead sign-in with its Cancel for ever); a network failure still throws
        status: (id) => mountsApi(`${CHANNEL_OAUTH_ENDPOINTS.status}?flowId=${enc(id || flowId || '')}`).catch((e) => { if (e && e.body && typeof e.body === 'object' && e.body.error) return { ...e.body, running: false, error: endedLine(e.body) }; throw e; }),
        callback: (b) => post(CHANNEL_OAUTH_ENDPOINTS.callback, { url: b.url, flowId }),
      },
    });
    if (hook) blocks.push(hook);
  }
  return ctx;
}

/** B-e630 (主开发's ruling 2026-11-18): opened FOR a conversation (the chat's «Connect <type>»), a type whose capability row says
 *  a browser sign-in can stand for it says so when this conversation may not use at least one of the person's browser profiles —
 *  the grant facts only (the may-use view; PURE browserSignInFold), no profile named or guessed; its door is the conversation's own
 *  «What it may use» (each profile it may not use there, with its «Who can use it») — nothing is granted here. Filled when the
 *  facts land; nothing drawn when they say nothing. */
function browserSignInNode(app, k, conversation, mayUseFacts) {
  const box = document.createElement('div'); box.className = 'ch-bsi'; box.hidden = true;
  mayUseFacts().then((r) => {
    const fold = r && r.ok ? browserSignInFold(true, r.view) : null;
    if (!fold) return;
    const words = document.createElement('div'); words.className = 'mounts-note'; words.textContent = tr('If a browser profile is signed in to {site}, it can be used instead of a new sign-in.', { site: String(k.label || k.kind) });
    const door = document.createElement('button'); door.type = 'button'; door.className = 'mounts-btn ch-bsi-door'; door.textContent = tr('Allow this conversation to use one');   // the dialog's own button (the pictures: an icon button's fixed box overflowed the dialog)
    // the ONE home: this conversation's «What it may use», where each profile it may not use stands with its «Who can use it»
    door.onclick = () => { const s = (app.sidebar?._allSessions || []).find((x) => x && x.webuiId === conversation.webuiId); if (s && typeof app.openSessionProps === 'function') app.openSessionProps(s, { section: 'may-use' }); else if (typeof app.openBrowserProfiles === 'function') app.openBrowserProfiles(); };
    const col = document.createElement('div'); col.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin:2px 0;min-width:0;';
    col.append(words, door); box.replaceChildren(col); box.hidden = false;
  }).catch(() => { /* no facts: nothing claimed */ });
  return box;
}

// ── RE-AUTHORIZE (§8.1 #3: the storage re-authorize dialog, verbatim + the client select) ──
/** `preselect` = `{client, appId, appSecret}` (Edit's switched client). */
export async function showReauthAccountDialog(app, a, { kinds = null, preselect = null } = {}) {
  const spec = { ...specOf(a, kinds), mountClients: await mountClientsOf(a.kind) };
  const provider = providerOf(a);
  const signin = signinOf(spec);
  let custom = null;
  if (preselect && preselect.client === 'custom') custom = { appId: preselect.appId || '', appSecret: preselect.appSecret || '' };
  else if (clientValueOf(a, spec.presets) === 'custom') {
    // D3: the account's own client, prefilled (the owner-only config route — never the digest)
    const r = await fetchJson(`/api/channels/adapters/${enc(a.id)}/config`);
    const c = r && r.config && r.config.client;
    if (c) custom = { appId: c.appId || '', held: !!c.secretSet };   // THE WRITE-ONLY LAW: the secret is held, never sent — empty = the account's own
  }
  let closed = false;   // r4: the dialog closed (its onClose) — a watcher its start makes after that is taken at once
  const expired = (a.auth || {}).state === 'expired';
  let watcher = null;
  const d = reauthDialog({ key: a.id,
    id: 'chan-reauth-dialog',
    title: tr('Re-authorize "{name}"', { name: accountName(a) }),
    hint: expired
      ? tr('{provider} reported the saved sign-in as expired or revoked. Sign in again to mint a fresh token — nothing else about the account changes.', { provider: signin })
      : tr('Sign in with {provider} to mint this account’s token — nothing else about the account changes.', { provider: signin }),
    signinLabel: tr('Sign in with {provider}', { provider: signin }),
    provider: signin,
    fields: clientFieldSpecs(spec, { value: preselect ? preselect.client : clientValueOf(a, spec.presets), custom, hint: tr('The account’s own client by default; pick another and the new token is minted under it.') }),
    savingText: tr('Signed in — reconnecting…'),
    live: true,   // lane gmail-connect-wall (law 2): the button opens the sign-in again, Cancel is a visible button, a close ends only a sign-in that needs this dialog
    ...pasteOpts(spec),
    start: async (vals) => {
      // lane pod-oauth-callback: a consent landing here carries its other road (the copy-the-address way, `road: 'loopback'`)
      const go = async (road) => {
        const r = await post(`/api/channels/adapters/${enc(a.id)}/reauthorize`, { ...choiceBody(vals), ...(road ? { road } : {}) });
        if (watcher) watcher.off();
        watcher = authWatcher(app, a.id, (r.adapter && r.adapter.lastAuthAt) || null);
        // r4 (acceptance r3: ✕ while «Preparing authorization…» — the POST, up to 8 s for Lark's scope read — closed with no
        // watcher yet; this one then listened for the page's life): a dialog closed meanwhile takes it at once
        if (closed) { watcher.off(); watcher = null; }
        return { flowId: (r.flow && r.flow.flowId) || null, url: r.flow && r.flow.consentUrl, notice: flowNotice(r.flow), pasteHint: publicPasteHint(r.flow, a), narrow: narrowOf(r.flow, () => post(`/api/channels/adapters/${enc(a.id)}/auth/narrow`, {})), ...routeTrouble(r.flow, spec, (road) => go(road), presetIn(spec, vals.client)) };
      };
      return go(null);
    },
    status: async () => (watcher ? watcher.state() : {}),
    cancel: (id) => post(`/api/channels/adapters/${enc(a.id)}/auth/cancel`, id ? { flowId: id } : {}), askFirst: showConfirmDialog,   // r4: by its id (the dialog ends only what it started)   // lane lark-refresh-stall r2: Escape on a running sign-in asks first
    onClose: () => { closed = true; if (watcher) { watcher.off(); watcher = null; } },   // r3: a dialog that closes takes its watcher's listeners with it (r4: and one its start makes after the close)
    callback: async (url) => { await post(`/api/channels/adapters/${enc(a.id)}/auth/finish`, { url }); return { token: a.id }; },
    finish: async (_token, { close }) => {
      if (watcher) watcher.off();
      showToast(tr('{provider} re-authorized', { provider }));
      close();
    },
  });
  d.body.dataset.chanDialog = 'reauth';
  d.body.dataset.adapter = a.id;
  return d;
}

// ── EDIT (§8.1 #4: the storage edit grammar — every parameter prefilled, D3) ──
function authFactText(a) {
  const auth = a.auth || {};
  const bits = [];
  bits.push(auth.state === 'connected' ? tr('Signed in') : auth.state === 'expired' ? tr('The sign-in expired or was revoked') : auth.state === 'needs-credentials' ? tr('No usable OAuth client') : tr('Not signed in'));
  if (auth.user && !auth.self) bits.push(String(auth.user));
  if (auth.expiresAt && Number.isFinite(Number(auth.expiresAt))) bits.push(tr('sign-in valid until {date}', { date: dateOf(Number(auth.expiresAt), { full: true, words: true }) }));
  return bits.join(' · '); // lane ui-plain-words channels-accounts-13: the granted scopes are the fold's (authFactNode)
}
/** The sign-in fact as a node: the plain line, and the vendor's raw scope names folded under it. */
function authFactNode(a) {
  const d = document.createElement('div');
  d.className = 'mounts-note';
  d.textContent = authFactText(a);
  const scopes = Array.isArray(a.auth && a.auth.scopes) ? a.auth.scopes : [];
  const fold = techFold(scopes.length ? [tr('scopes {list}', { list: scopes.join(', ') })] : [], { mono: true, className: 'chan-auth-scopes' });
  if (fold) d.appendChild(fold);
  return d;
}
export async function showEditAccountDialog(app, a, { kinds = null } = {}) {
  const r = await fetchJson(`/api/channels/adapters/${enc(a.id)}/config`);
  if (!r || r.error || !r.config) { showToast(routeErrorText(r), { type: 'error' }); return null; }
  const cfg = r.config;
  const spec = specOf(a, kinds);
  const provider = providerOf(a);
  const name = accountName(a);
  const cur = clientValueOf(a, cfg.presets || spec.presets);
  const custom = cfg.client ? { appId: cfg.client.appId || '', held: !!cfg.client.secretSet } : null;   // THE WRITE-ONLY LAW: held, never sent
  const honesty = cfg.senderHonestyLine === true ? 'on' : cfg.senderHonestyLine === false ? 'off' : 'default';
  const rxPolicy = ['propose', 'direct', 'off'].includes(a.reactionPolicy) ? a.reactionPolicy : 'propose';
  // lane channel-agent-watch W2: may agents see the LIST of this account's conversations (titles only, to ask for one)
  const dir = a.agentDirectory && typeof a.agentDirectory === 'object' ? a.agentDirectory : { groups: true, singles: false };
  // 主开发 r8849 (the owner, 2026-12-04: «邮件默认当作单聊吧»): an account whose adapter declares every conversation of the single-chat
  // class (mail) has ONE switch — its mail subjects; the group switch covers nothing there and is not drawn (never a greyed control)
  const mailClass = a.directoryClass === 'single';
  // lane account-policy-door: the account's SENDING POLICY — the SAME PURE row as its Reach & policy… (one value, two doors)
  const pol = a.policy && typeof a.policy === 'object' ? ownerPolicyModel(app, { grain: 'account', policy: a.policy, tr }) : null;
  // lane guards-door: the guards under the select — the SAME rows as the Reach & policy… row (instance switches: a click applies at once)
  const guardsNode = pol ? el('div', 'chan-policy-guards-box') : null;
  const paintGuards = () => { const cur = guardsNode.firstChild; if (cur && cur._guardOff) cur._guardOff(); guardsNode.replaceChildren(guardRowsEl(app, ownerPolicyModel(app, { grain: 'account', policy: a.policy, tr }), { repaint: paintGuards })); };
  if (guardsNode) paintGuards();
  const fields = [
    { key: 'name', label: tr('Name'), value: cfg.label || a.label || '' },
    ...clientFieldSpecs({ ...spec, presets: cfg.presets || spec.presets }, { value: cur, custom, secretType: 'text',
      hint: tr('This account’s token was minted under this client. Switching the client means signing in again — Save opens Re-authorize.'),
      secretHint: tr('Secrets are never shown again after saving — only replaced.') }),
    { key: 'authfact', label: tr('Sign-in'), type: 'node', node: authFactNode(a) },
    ...optionFieldSpecs(spec.optionsSchema, { values: cfg.options || {}, presets: spec.presets || [] }),
    ...(cfg.push ? [pushClaimSpec(cfg.push.claimedExclusive)] : []),
    ...(a.senderHonestyLine ? [{ key: 'honesty', label: tr('Sender line'), type: 'select', value: honesty, options: [['default', tr('Instance default')], ['on', tr('on')], ['off', tr('off')]],
      hint: tr('When on, a message an AGENT drafted goes out with one trailing line naming the agent. Your own drafts never get one. The approval card says who the recipient will see either way.') }] : []),
    // lane channel-threads (spec §2.6): what an AGENT's reaction does on this account — only where the channel can react
    ...(a.reactions && a.reactions.add ? [{ key: 'reactionPolicy', label: tr('Agent reactions'), type: 'select', value: rxPolicy, options: [['propose', tr('You approve each one')], ['direct', tr('As the channel policy allows')], ['off', tr('Off')]],
      hint: tr('An agent can propose an emoji reaction on a message; it shows in your name. "As the channel policy allows" sends it directly only where the channel sends replies directly and the agent may send.') }] : []),
    ...(pol ? [{ key: 'policy', label: tr('Sending policy'), type: 'select', value: pol.value || '', options: pol.choices.map((c) => [c.value || '', c.label]), hint: pol.sourceText },
      { key: 'guards', label: tr('Sending guards — every account, applied at once'), type: 'node', node: guardsNode }] : []),
    ...(mailClass ? [] : [{ key: 'dirGroups', label: tr('Agents see the list of group chats'), type: 'select', value: dir.groups === false ? 'off' : 'on', options: [['on', tr('Yes (the default)')], ['off', tr('No')]],
      hint: tr('An agent sees the TITLES of group chats it cannot read, so it can ask you for one. Never a message, never a name beyond the title.') }]),
    mailClass
      ? { key: 'dirSingles', label: tr('Agents see the list of mail subjects'), type: 'select', value: dir.singles === true ? 'on' : 'off', options: [['off', tr('No (the default)')], ['on', tr('Yes')]],
        hint: tr('An agent sees the SUBJECTS of mail threads it cannot read only while this is on, so it can ask you for one. A subject often names people and matters, so it is off unless you turn it on. Never a message, never an address.') }
      : { key: 'dirSingles', label: tr('Agents see the list of single chats'), type: 'select', value: dir.singles === true ? 'on' : 'off', options: [['off', tr('No (the default)')], ['on', tr('Yes')]],
        hint: tr('A single chat\'s title is usually the other person\'s name, so it is off unless you turn it on.') },
  ];
  const ctx = mountsDialog(`${tr('Edit')} "${name}"`, fields, tr('Save'), async (v, { close }) => {
    const patch = {};
    if (v.name && v.name !== (cfg.label || '')) patch.label = v.name;
    const opts = changedOptions(v, spec.optionsSchema, cfg.options || {});
    if (Object.keys(opts).length) patch.options = opts;
    if (cfg.push && v.push !== (cfg.push.claimedExclusive || 'unknown')) patch.push = { claimedExclusive: v.push };
    if (a.senderHonestyLine && v.honesty !== honesty) patch.senderHonestyLine = v.honesty === 'on' ? true : v.honesty === 'off' ? false : null;
    if (a.reactions && a.reactions.add && v.reactionPolicy && v.reactionPolicy !== rxPolicy) patch.reactionPolicy = v.reactionPolicy;
    if (pol && v.policy !== undefined && (v.policy || null) !== pol.value) { patch.policy = v.policy || null; patch.base = pol.own; }
    if (mailClass ? (v.dirSingles === 'on') !== (dir.singles === true) : ((v.dirGroups === 'on') !== (dir.groups !== false) || (v.dirSingles === 'on') !== (dir.singles === true))) patch.agentDirectory = { groups: mailClass ? dir.groups !== false : v.dirGroups === 'on', singles: v.dirSingles === 'on' };   // r8849: a mail account's group value kept as it stands (it covers nothing there)
    const switching = switchesClient({ ...a, credentialKey: cfg.credentialKey, customClient: custom ? { appId: custom.appId } : null }, v, '', cfg.presets || spec.presets);
    if (!switching && v.client === 'custom' && v.csec) patch.credential = { appId: v.cid, appSecret: v.csec };   // a held secret's box starts empty: typed = replaced
    if (Object.keys(patch).length) await capi(`/api/channels/adapters/${enc(a.id)}`, { method: 'PUT', body: JSON.stringify(patch) });
    close();
    // SWITCHING THE CLIENT IS A RE-AUTHORIZATION (the mount semantics, D2's twin): never a silent re-point
    if (switching) showReauthAccountDialog(app, a, { kinds, preselect: { client: v.client, appId: v.cid, appSecret: v.csec } });
    else if (Object.keys(patch).length) showToast(tr('Saved.'));
  }, { id: 'chan-account-edit', key: a.id, changed: () => Object.entries(ctx.inputs).some(([k, x]) => x.tagName === 'SELECT' && x.value !== drawn[k]) });   // its lists apply on Save only: a changed one is a draft like a typed word
  if (ctx.body.dataset.chanDialog) return ctx;   // raised: the same account's form, as it was (its doors were drawn a second time)
  const drawn = Object.fromEntries(Object.entries(ctx.inputs).map(([k, x]) => [k, x.value]));
  ctx.body.dataset.chanDialog = 'edit';
  ctx.body.dataset.adapter = a.id;
  const acts = ctx.body.querySelector('.dialog-actions');
  const note = el('div', 'mounts-note', tr('Applied on save — the account re-reads with the new settings; switching the client opens Re-authorize first.'));
  ctx.body.querySelector('.cfg-err').before(note);
  // two doors into another form: something typed or picked here and not saved ⇒ this one asks first (r18617)
  const reauthB = btn(tr('Re-authorize {provider}…', { provider }), () => ctx.leave(() => showReauthAccountDialog(app, a, { kinds })));
  const dupB = btn(tr('Duplicate…'), () => ctx.leave(() => showDuplicateAccountDialog(app, a, { kinds })));
  const delB = btn(tr('Remove…'), async () => { if (await removeAccount(app, a)) ctx.close(); }, 'mounts-btn-danger');
  delB.title = tr('Remove this account (nothing is deleted on {provider})', { provider });
  reauthB.dataset.act = 'reauth'; dupB.dataset.act = 'duplicate'; delB.dataset.act = 'remove';
  acts.prepend(reauthB, dupB, delB);
  return ctx;
}

// ── DUPLICATE (§8.1 #2, D4: the declared DUPLICATE_FIELDS — its own consent) ──
export async function showDuplicateAccountDialog(app, a, { kinds = null } = {}) {
  const r = await fetchJson(`/api/channels/adapters/${enc(a.id)}/config`);
  if (!r || r.error || !r.config) { showToast(routeErrorText(r), { type: 'error' }); return null; }
  const cfg = r.config;
  const spec = specOf(a, kinds);
  const presets = cfg.presets || spec.presets;
  const signin = signinOf(spec);
  const cur = clientValueOf({ ...a, credentialKey: cfg.credentialKey }, presets);
  const custom = cfg.client ? { appId: cfg.client.appId || '', held: !!cfg.client.secretSet } : null;   // THE WRITE-ONLY LAW: held, never sent (the copy's server copies it)
  const copyName = tr('{name} (copy)', { name: a.label || a.id });
  const fields = [
    { key: 'name', label: tr('Name'), value: copyName },
    { key: 'kindLabel', label: tr('Type'), value: spec.label, readonly: true },
    ...clientFieldSpecs({ ...spec, presets }, { value: cur, custom, hint: tr('Copied from the original; you can change it.') }),
    ...optionFieldSpecs(spec.optionsSchema, { values: cfg.options || {}, only: 1, presets: spec.presets || [] }),
    ...(cfg.push ? [pushClaimSpec(cfg.push.claimedExclusive)] : []),
    { key: 'copied', type: 'note', value: tr('Copied: the type, the OAuth client, the query, the push claim, the sender line. NOT copied: the token (a login is one person’s consent), refresh overrides, access grants and notifications, reach grants, the message log — the copy signs in on its own.') },
    { key: 'flow', label: tr('{provider} authorization', { provider: signin }), type: 'hidden', hint: tr('This copy needs its own sign-in — another account, or the same one authorized again.') },
  ];
  // THE COPY EXISTS FROM ITS FIRST SIGN-IN ATTEMPT (the server's duplicate =
  // an unauthorized record whose own consent follows); a dialog dismissed
  // before that consent landed removes it again — nothing half-made stays.
  let dupId = null, watcher = null, committed = false, signedIn = false, createdName = null, dupBlock = null;
  const readVals = () => Object.fromEntries(Object.entries(ctx.inputs).map(([k, e]) => [k, e.value.trim()]));
  const ensure = async (vals) => {
    if (dupId) return dupId;
    const d = await post(`/api/channels/adapters/${enc(a.id)}/duplicate`, { name: vals.name || copyName });
    dupId = d.adapter.id;
    createdName = vals.name || copyName;
    joinedToast(d, createdName);
    const patch = {};
    const opts = changedOptions(vals, spec.optionsSchema, cfg.options || {}, 1);
    if (Object.keys(opts).length) patch.options = opts;
    if (cfg.push && vals.push !== (cfg.push.claimedExclusive || 'unknown')) patch.push = { claimedExclusive: vals.push };
    if (Object.keys(patch).length) await capi(`/api/channels/adapters/${enc(dupId)}`, { method: 'PUT', body: JSON.stringify(patch) });
    ctx.body.dataset.adapter = dupId;
    return dupId;
  };
  const ctx = mountsDialog(tr('Duplicate "{name}"', { name: accountName(a) }), fields, tr('Create & connect'), async (v, { close }) => {
    if (!v.flow) {
      // Create & connect = create AND sign in: the consent starts here when it has not yet
      ctx.body.querySelector('.mounts-drive-connect .mounts-btn-primary')?.click();
      throw new Error(tr('Approve access on the sign-in page (or paste the address back below), then press Create & connect again.'));
    }
    if (v.name && createdName && v.name !== createdName) await capi(`/api/channels/adapters/${enc(dupId)}`, { method: 'PUT', body: JSON.stringify({ label: v.name }) });
    committed = true;
    if (watcher) watcher.off();
    close();
    showToast(tr('{name} created and connected', { name: v.name || copyName }));
  }, { id: 'chan-account-duplicate', key: a.id,
    onClose: () => {
      if (dupBlock) dupBlock.close();   // r4 (THE LAW: closing is an act): no answer after this draws or opens a page
      if (watcher) watcher.off();
      if (committed || signedIn || !dupId) return;
      fetchJson(`/api/channels/adapters/${enc(dupId)}`, { method: 'DELETE' }).catch(() => {});
    },
  });
  if (ctx.body.dataset.chanDialog) return ctx;   // raised: the same account's copy, as it was
  ctx.body.dataset.chanDialog = 'duplicate';
  dupBlock = wireOAuthConnect(ctx, {
    tokenKey: 'flow', backend: a.kind, label: tr('Connect {label}', { label: signin }), provider: signin, ...pasteOpts(spec),
    // lane gmail-connect-wall (law 2): the copy's sign-in opens again (its account's earlier one is replaced) and cancels in one press
    live: { again: tr('Open the {provider} sign-in again', { provider: signin }), cancel: (fid) => (dupId ? post(`/api/channels/adapters/${enc(dupId)}/auth/cancel`, fid ? { flowId: fid } : {}) : null) },   // r4: by its id
    finishText: (user) => (user ? tr('✓ Connected as {user} — finish with the “Create & connect” button below.', { user: String(user).slice(0, 200) }) : tr('✓ Connected — finish with the “Create & connect” button below.')),
    endpoints: {
      start: async () => {
        const vals = readVals();
        const id = await ensure(vals);
        const body = switchesClient({ ...a, credentialKey: cfg.credentialKey, customClient: custom ? { appId: custom.appId } : null }, vals, '', presets) || (vals.client === 'custom' && vals.csec !== ((custom && custom.appSecret) || '')) ? choiceBody(vals) : {};
        // lane pod-oauth-callback: the copy's consent words its paste-back like Connect's (a route consent carries its other road)
        const go = async (road) => {
          const rr = await post(`/api/channels/adapters/${enc(id)}/reauthorize`, road ? { ...body, road } : body);
          if (watcher) watcher.off();
          watcher = authWatcher(app, id, (rr.adapter && rr.adapter.lastAuthAt) || null);
          return { flowId: (rr.flow && rr.flow.flowId) || null, url: rr.flow && rr.flow.consentUrl, notice: flowNotice(rr.flow), pasteHint: publicPasteHint(rr.flow, spec), narrow: narrowOf(rr.flow, () => post(`/api/channels/adapters/${enc(id)}/auth/narrow`, {})), ...routeTrouble(rr.flow, spec, (road) => go(road), presetIn(spec, vals.client)) };
        };
        return go(null);
      },
      status: async () => {
        const st = watcher ? watcher.state() : {};
        if (st.token) signedIn = true;
        return st.fail ? { error: st.fail } : { token: st.token || null, running: true };
      },
      callback: async (b) => { await post(`/api/channels/adapters/${enc(dupId)}/auth/finish`, { url: b.url }); signedIn = true; return { token: dupId }; },
    },
  });
  return ctx;
}

// ── REMOVE (§8.1 #5, D5: refused BY NAME while referenced) ────────────────
/** r2878 + r2943 (B-92fc): what is left of a removed account's local copy, by kind, in the person's words (none named = its local copy) —
 *  the removal's toast, the Channels panel's line and the add's note read the same words */
export function purgeLeftText(left) {
  const KINDS = { logs: tr('its messages'), files: tr('its fetched files'), own: tr('its pictures and memos'), stamps: tr("its conversations' fetch times") };   // stamps: B-360d r4666 (2)
  return Array.isArray(left) && left.length ? left.map((k) => KINDS[k] || tr('its local copy')).join(', ') : tr('its local copy');
}
/** r2943 (B-92fc, L3): an account added under the id of a removed one whose local copy was not all removed — said ONCE, at the add */
function joinedToast(r, name) { if (r && r.leftJoined) showToast(tr('"{name}" was added under the id of a removed account whose local copy was not all removed — what was left ({left}) is now part of this account', { name, left: purgeLeftText(r.leftJoined.left) }), { type: 'warn', duration: 12000 }); }
/** Remove an account: confirm → DELETE; `409 account-referenced` opens the
 *  refusal naming each reference. Resolves true when the account is gone. */
export async function removeAccount(app, a) {
  const name = accountName(a);
  const provider = providerOf(a);
  // design 012: an adapter that declares `retention: 'purge-on-remove'` (Slack) takes its local copy with it — said in the confirm (accountRemoveWords)
  // B-3774 (b) (主开发 r8076 (1) / r8348 must 2): the confirm is channel-caps accountRemoveWords — its retention's sentence, then the files
  // agents fetched through its api door, counted WHATEVER the retention (the purge branch dropped the count: an operator's precedence)
  const yes = await showConfirmDialog({ title: tr('Remove "{name}"?', { name }), message: accountRemoveWords(a, { t: tr, provider }), confirmText: tr('Remove'), danger: true });
  if (!yes) return false;
  const r = await fetchJson(`/api/channels/adapters/${enc(a.id)}`, { method: 'DELETE' });
  if (r && r.code === 'account-referenced') { showRemoveRefusedDialog(app, a, (r.detail && r.detail.refs) || []); return false; }
  if (!r || r.error) { showToast(routeErrorText(r), { type: 'error' }); return false; }
  // B-3774 (b) (主开发 r9198 must 2): EVERY branch below that warns ALSO says the agents' files stayed (apiLeft) — never only the plain one
  const also = (text) => withApiLeft(text, r, { t: tr });
  // 主开发 r2878 + r2943 (B-92fc): part of its local copy COULD NOT be removed now — what is left, by kind, and that the Channels panel lists
  // it with «Try again» (or that it could not be noted there); a journal owed beside it is said in the same toast
  if (r && Array.isArray(r.purgeLeft) && r.purgeLeft.length) { const left = purgeLeftText(r.purgeLeft); showToast(also((r.markUnwritten ? tr('Removed "{name}" — {left} could not be removed from disk now, and VibeSpace could not note it to list it again', { name, left }) : tr('Removed "{name}" — {left} could not be removed from disk now; the Channels panel lists it with Try again', { name, left })) + (r.journalOwed ? ' ' + tr('Some of its saved data is not erased from disk yet either; it is erased when the disk takes the next write') : '')), { type: 'warn', duration: 12000 }); return true; }
  // B-360d unit 1 (r1542 (1)): a removal whose journal is not rewritten yet says so — some of its data stays on disk until then
  if (r && r.stampsHeld) { showToast(also(r.stampsHeld === 'index' ? tr("The removed account {name}: its conversations' fetch times are not erased from disk yet — the conversation list could not be read at this start; they are erased after the next start that reads it", { name }) : tr("The removed account {name}: its conversations' fetch times are not erased from disk yet — their file could not be read at this start; they are erased after the next start that reads it", { name })), { type: 'warn', duration: 9000 }); return true; }   // r5016 (1): the held family's own sentence on the first removal too
  if (r && r.journalOwed) { showToast(also(tr('Removed "{name}" — some of its saved data is not erased from disk yet; it is erased when the disk takes the next write', { name })), { type: 'warn', duration: 9000 }); return true; }
  if (r && r.apiLeft) { showToast(tr('Removed "{name}" — the files agents fetched through it could not be removed from disk now', { name }), { type: 'warn', duration: 9000 }); return true; }   // B-3774 (b): said, never silent
  showToast(tr('Removed "{name}"', { name }));
  return true;
}
/** One reference, in words (each a user / vendor string → textContent). */
function refText(ref, outboxN) {
  const who = (p) => (p && (p.name || p.id)) || '?';
  if (ref.kind === 'access' || ref.kind === 'assignment') return tr('access: {conv} → {who}', { conv: ref.scope === 'account' ? tr('the whole account') : (ref.title || ref.convId || ref.key), who: who(ref.principal) });
  if (ref.kind === 'reach') return tr('reach: {who} may see the whole account', { who: who(ref.principal) });
  if (ref.kind === 'outbox') return tr('outbox: {n} proposal(s) awaiting approval', { n: outboxN });
  return String(ref.kind || '');
}
/** lane ui-needs-a-button (the verifier's list for picks 3–6): the grain that HOLDS an access reference — a RULE's own (`scope:
 *  'pattern'`, `key` = the rule's id: channels-auth referencesOf), the whole account's, or that conversation's. A rule's row is in
 *  neither the account's nor a conversation's Grant access, so its «Release…» opens the rule's (showGrantAccessDialog {kind:'pattern'}). */
export function refTarget(a, ref) {
  if (ref && ref.scope === 'pattern' && ref.key) return { kind: 'pattern', adapter: a, id: String(ref.key) };
  return !ref || ref.scope === 'account' || !ref.convId ? { kind: 'account', adapter: a } : { kind: 'conversation', conv: { adapterId: a.id, id: ref.convId } };
}
/** lane ui-needs-a-button (channels-accounts-4): the door that releases ONE reference — the dialog that holds it (an access row:
 *  the Grant access of its grain — refTarget; a reach: the account's Reach & policy); an outbox proposal: the Outbox. */
function refDoor(app, a, ref, close) {
  const open = (fn) => () => { close(); fn(); };
  if (ref.kind === 'access' || ref.kind === 'assignment') {
    const target = refTarget(a, ref);
    return { label: tr('Release…'), kind: 'secondary', door: 'release-access', run: open(() => import('./channel-filter-editor.js').then((m) => m.showGrantAccessDialog(app, target))) };
  }
  if (ref.kind === 'reach') return { label: tr('Release…'), kind: 'secondary', door: 'release-reach', run: open(() => showAccountReachDialog(app, a)) };
  if (ref.kind === 'outbox' && app && typeof app.openChannelOutbox === 'function') return { label: tr('Open Outbox'), kind: 'secondary', door: 'outbox', run: open(() => app.openChannelOutbox()) };
  return null;
}
export function showRemoveRefusedDialog(app, a, refs) {
  const { body, close, raised } = createModalShell({ id: 'chan-remove-refused', key: a && a.id, title: tr('Cannot remove "{name}"', { name: accountName(a) }), dialogClass: 'chan-dialog', escapeToClose: true, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  body.dataset.chanDialog = 'remove-refused';
  const warn = el('div', 'chan-flow-refusal chan-warn');
  warn.append(icon('alert', 12), el('span', '', tr('This account is still referenced — release these first:')));
  const list = el('div', 'chan-remove-refs');
  const outboxN = refs.filter((r) => r.kind === 'outbox').length;
  let outboxDrawn = false;
  for (const ref of refs) {
    if (ref.kind === 'outbox') { if (outboxDrawn) continue; outboxDrawn = true; }
    // lane ui-needs-a-button (channels-accounts-4): each reference carries the door that releases it (the dialog that holds it)
    const release = refDoor(app, a, ref, close);
    const line = needLine({ words: `· ${refText(ref, outboxN)}`, cls: 'dialog-hint', doors: [release] });
    line.dataset.refKind = ref.kind;
    list.appendChild(line);
  }
  const p = el('p', 'dialog-hint', tr('Disconnect only drops the token and keeps these; Remove needs them released first.'));
  const actions = el('div', 'dialog-actions');
  const disc = btn(tr('Disconnect'), async () => {
    const yes = await showConfirmDialog({ title: tr('Disconnect'), message: tr('Disconnect {label}? The token is dropped; conversations stay.', { label: accountName(a) }), confirmText: tr('Disconnect'), danger: true });
    if (!yes) return;
    const r = await fetchJson(`/api/channels/adapters/${enc(a.id)}/disconnect`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!r || r.error) { showToast(routeErrorText(r), { type: 'error' }); return; }
    close();
  });
  disc.dataset.door = 'disconnect';
  actions.appendChild(disc);
  const done = document.createElement('button');
  done.type = 'button'; done.className = 'btn-create'; done.textContent = tr('Close');
  done.onclick = close;
  actions.appendChild(done);
  body.append(warn, list, p, actions);
  return { close, body };
}
