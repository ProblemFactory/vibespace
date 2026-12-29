#!/usr/bin/env node
// test-vault-words — THE `vault_locked` SENTENCE CENSUS (lane vault-manual-and-lock — design q-043 D3 ⑤ / D4; the brief's item
// 4: every place the product words a LOCKED vault to a PERSON or an AGENT says the same two facts — THE OWNER HAS BEEN TOLD
// (For you names what waits on it; an agent: the user has already been told) and WHERE TO UNLOCK (a person: Unlock… / the
// second password; an agent: on this instance's page) — the refusal-notice lane's agent words, extended to every person's).
// Fast tier, pure text (acorn over the tracked tree — nothing runs):
//   ① THE SITES — every string / template literal and regex of src/ + data/bin/ + server.js (git ls-files; the i18n tables
//      and the generated agentd bundle aside) that words a locked vault is GREP-DERIVED; each is a ROW (file, a needle of its
//      words, its class, why) — a NEW site with no row ⇒ RED, a row whose site is gone ⇒ RED
//   ② THE TWO FACTS — a `person` row says TOLD + WHERE in a person's words, an `agent` row in an agent's, `both` either way,
//      a `foryou` row (the vault's own For-you item IS the telling) says WHERE; a `carried` row (a store's own error — the
//      refusal-notice lane kept them neutral) names the row that re-words it for its reader (it must be one that says
//      both); `label` / `match` / `log` rows name nothing a reader must act on (why ≥ 40 characters). A person row's
//      zh / ja translation carries the two facts too (待你处理 / 解锁 · あなた宛て / 解除)
//   ③ THE SEVEN PLACES the r1 verify named (the strip, the For-you item, the CLI exit text, the pty-wrapper wait, the device
//      card, the relay card, the channels card) are rows that SAY both — never exempt
//   ④ THE AGENT'S WORDS — every `agentWords(<what>)` names where (the TOLD clause is the function's own, src/vault-blocked.js)
//   ⑤ MUTANTS (the census over a patched copy of the text, in memory): a new hand-written locked sentence; the channels card
//      without its TOLD; the pty-wrapper wait without its facts; an agentWords without where; a dead row ⇒ each RED
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const acorn = require(path.join(REPO, 'node_modules/acorn'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : '')); } };

// ── THE TWO FACTS, by reader ──
const P_TOLD = /For you names|already been told|the owner has been told/;          // a person: For you names what waits on it
const P_WHERE = /Unlock…|the second password|click to unlock/;                      // a person: the door (the strip's / the dialog's Unlock…)
const A_TOLD = /(?<!not )already (?:been )?told|the owner has (?:been told|the unlock item)/;     // an agent: the user knows — never ask them
const A_WHERE = /on this instance's page|from the page/;                            // an agent: where a PERSON unlocks it
const PHRASE = /vault (?:is|was) (?:locked|sealed)|vault locked|locked vault|unlocks? the vault|waiting for the vault|waits for the vault|保险库(?:已?锁|未解锁)|保管庫.{0,3}ロック/i;
const STATE_KEYS = new Set(['vault_locked', 'vault-locked']);   // a word map's key / a switch case on the state: its words are a site whatever they say (the review: a reworded sentence slips a phrase)
const CLASSES = ['person', 'agent', 'both', 'foryou', 'carried', 'label', 'match', 'log'];

// ── THE ROWS: [needle (a substring of the site's words), class, why, { via, with }] per file ──
const K1 = 'The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)';
const K1N = 'The vault is locked — unlock it first';   // the rows' needle: a site that drops a fact stays ITS row's, judged without it
const TAIL = 'Unlock… at the top of the page; For you names what is waiting on it';
const ROWS = {
  // B-d578 F2 cure (r2939 (7)): a conversation at every member's wall whose pool's fallback the locked vault keeps out — its own line, once (zh / ja)
  'src/server/usage-pool-engine.js': [['but the vault is locked — For you names what waits on it; Unlock… there', 'person', 'the pool\'s fallback waits for the vault: its own line in the conversation, once an episode (lane lg-providers)']],
  // lane human-cli: `vibespace chat` opened read-only on a session the hub last said waits for the vault (its row's inputHeld) — the person at the machine
  'src/lib/window-fill-panel.js': [['the vault is locked — Unlock… in the dialog that opened', 'foryou', 'B-47aa U1: the window fill panel\'s row a locked vault stopped — nothing was typed; like a For-you item this line IS the telling (主开发 r6441 (A): the fill\'s own read checks the lock first and files NO hub notice); the unlock dialog opens right there, the person presses again']],
  'src/lib/window-standing-view.js': [['You left the conversation before it out of a stored secret', 'foryou', 'row B-0848: the bar in a terminal whose next conversation waits for the vault: the line itself is the telling, in the window it stops, and says where to unlock'],
    ['You left the one before it out of a stored secret', 'foryou', 'row B-8656: the same bar in a chat that was cleared, and its row of the list: the line itself is the telling, and says where to unlock']],
  'src/window-standing.js': [['You left the conversation before it out of a stored secret', 'foryou', 'row B-0848: the refusal of a press that opens such a conversation, on the page of the person who pressed: said there, with where to unlock'],
    ['You had left it out of a stored secret', 'foryou', 'row B-9a0f: the refusal of a Restart of a terminal nobody had spoken in, on the page of the person who pressed: said there, with where to unlock'],
    ['You left what ran in it out of a stored secret', 'foryou', 'row B-9a0f, step two: the same, said before anything ends, on the page of the person who pressed']],
  'src/spawn/dial-hold.js': [['so VibeSpace cannot ask {machine} whether this conversation still runs there', 'person', 'row B-fb3d (主开发 r16834): a start on another machine asks what runs there first; the link and its key lie in this vault, so nothing is started: the refusal\'s own card']],
  'data/bin/vibespace': [['the hub\'s vault is locked and the session waits for it', 'person', 'lane human-cli: the person\'s CLI says why a chat is read-only (inputHeld vault-locked, the hub\'s last word with its age)']],
  // lane passkey-sink: the kernel road's refusal when the passkeys' sealed key cannot be opened (refusedText 'webauthn_key_locked') —
  // toward the AGENT: the user already knows, a person unlocks it on this instance's page, never ask them
  'src/browser-passkey.js': [['VibeSpace\'s saved passkeys cannot be opened right now', 'agent', 'lane passkey-sink: a kernel ceremony refused webauthn_key_locked — said to the agent\'s next verbs (PK.refusedText)']],
  // lane browser-login: a web login the custom kernel would fill — the agent's `vibespace-browser login` refused vault_locked (the fill, a
  // signup the vault would mint for); the person's own save doors (the Vault window's 网站登录…, the save-login card) say it as a field verdict
  'src/browser-login.js': [
    ['the vault is locked — the owner has already been told; a person unlocks it on this instance\'s page, and nothing is filled until then', 'agent', 'lane browser-login: LOCKED — `vibespace-browser fill --vault` refused vault_locked (BL.LOCKED, the fill verdict\'s words)'],
  ],
  'src/lib/browser-peer-links.js': [['cannot start until its owner unlocks the vault there', 'label', "row B-98ea lane B (主开发 r6996's words): the LINKED VibeSpace's vault, never this one's — nothing a reader here can unlock; that VibeSpace tells its own owner on its own page (the row's state)"]],
  'src/server/browser-peer-client.js': [['cannot start until its owner unlocks the vault there', 'label', "row B-98ea lane B (主开发 r6996's words): the LINKED VibeSpace's vault, never this one's — nothing a reader here can unlock; that VibeSpace tells its own owner on its own page (said to the asking agent)"], ['the vault is locked — the owner has already been told; a person unlocks it on this instance\'s page (Unlock…); nothing was sent to the linked VibeSpace', 'both', 'row B-98ea lane B: the person\'s «Add» or an agent\'s linked command while this VibeSpace\'s vault is locked (vault_locked) — refused before anything is sent']],
  'src/server/browser-logins.js': [['the vault is locked — the owner has already been told; a person unlocks it on this instance\'s page; no account was registered', 'agent', 'lane browser-login: a signup the vault could not seal before the fill (vault_locked) — nothing filled, no account made'],
    ['the vault is locked — unlock it, then save', 'label', 'the owner\'s own save doors (网站登录… in the Vault window, the save-login card\'s Save, a login\'s two-step binding — the owner 2026-11-17) answer it as a field verdict while the person is at the door — not a background refusal', { count: 3 }],
    ['the vault is locked — unlock it, then ', 'label', 'the owner\'s own pending-password Confirm / Discard doors (in the Vault window and on the pending-login For-you card) answer as a field verdict while the person is at the door — not a background refusal; + (lane login-request-card, one login, several sites) the person\'s own site add (and the words before it) / remove / merge doors and the login\'s own remove (a locked vault cannot read its sites) at the login\'s row, the same field verdict', { count: 10 }],
    ['the vault was locked meanwhile — unlock it, then remove the site', 'label', 'B-574d: the same door, the vault locked while the site\'s own grant row was on its way to the disk: a field verdict at the login\'s row']],   // B-ab6c: + «Use the previous password» (a person's press, answered at the door)
  'src/lib/vault-login-grants.js': [['The vault is locked — press Unlock…, then save again.', 'label', 'the web-login grant dialogs\' and the two-step dialog\'s save-time refusal line, its Unlock… press beside it (the door) — a field verdict while the person is in the dialog, not a background refusal (the owner 2026-11-17)']],
  'src/server/browser-proxy-logins.js': [['the vault is locked — the owner has already been told; a person unlocks it on this instance\'s page (Unlock…), then starts the browser again', 'both', 'B-8b87: a browser profile whose proxy login the locked vault holds — the launch refused by name (proxy_credential_unreadable; an agent\'s start reads it as the CLI\'s error) and the forwarder\'s 502 page'],
    ['the vault is locked — unlock it in the Vault window, then save', 'label', 'B-8b87: the person\'s own Save of a proxy login (New login… in the profile\'s proxy field) answers it as a field verdict while the person is at the door — not a background refusal'],
    ['the vault is locked — unlock it in the Vault window, then remove', 'label', 'B-8b87: the person\'s own Delete of a proxy login in the Vault window answers it as a field verdict while the person is at the door — not a background refusal']],
  'src/lib/browser-proxy-model.js': [['The vault is locked — press Unlock…, then save.', 'label', 'B-8b87 cure: the proxy dialog\'s save-time verdict line — the Unlock… press (proxyDoor) beside the words is the door; a field verdict while the person is in the dialog, not a background refusal'],
    ['The vault is locked — press Unlock…, then move the password again.', 'label', 'B-8b87 cure: the answer to the person\'s own «Move the password to the vault» press, in its toast WITH the Unlock… press — a verdict at the door, not a background refusal'],
    ['The vault is locked — press Unlock…, and the password moves once the vault is open.', 'label', 'B-7aef r2927: the answer to the person\'s own «Move the password to the vault» press on a toast road, WITH the Unlock… press whose unlock goes on into that move — a verdict at the door, not a background refusal'],
    ['The vault is locked — press Unlock…, then start the browser again.', 'label', 'B-8b87 cure: the answer to the person\'s own start press (Browse / Restart) on a profile whose proxy login the vault holds, in its toast WITH the Unlock… press — a verdict at the door; the background road (an agent\'s start, the forwarder\'s page) is browser-proxy-logins.js\'s `both` row']],
  'src/lib/vault-login-row.js': [['The vault is locked — unlock it, then save', 'label', 'the 网站登录… dialog\'s save-time verdict line (the same words as the paste box\'s) — a field verdict while the person is in the dialog, not a background refusal']],
  'src/lib/vault-totp-row.js': [['The vault is locked — unlock it first, then preview again', 'label', '添加… ▸ 两步验证…\'s preview-time verdict line (lane vault-totp-add) — 「解锁…」 beside the words is the door; a field verdict while the person is in the dialog, not a background refusal']],
  // r5746 unit two: the New Session form's automation keys row — a note beside the ticks (a ticked key is granted now and works once the vault opens), never a refusal: the conversation is created either way
  'src/lib/new-session-form.js': [['The vault is locked: a key ticked here is granted now and works once you unlock the vault', 'label', 'r5746 unit two: the form\'s automation keys row says a key ticked while the vault is locked is granted now and works once it is unlocked — a note beside the ticks, not a refusal (the Create runs either way); the row\'s Automation keys window door opens the Vault window, where it unlocks'],
    ['The vault is locked: a key ticked here works once you unlock the vault', 'label', 'row B-604a: the same note where the ticked key is not given at the create (an older conversation is brought back, or another machine has to say first that it began there), so it does not say «granted now»']],
  'src/lib/may-use-section.js': [['The vault is locked — unlock it in the Vault window to see what it may use there', 'label', 'Session Properties\' «What it may use» (unit what-it-may-use): while the vault is locked its grants cannot be verified — a read-only note in the owner\'s own section, the 保险库 door beside the words opens the Vault window to unlock it'],
    ['The vault is locked: a key ticked here is granted now and works once you unlock the vault', 'label', 'r5746 unit two: the keys\' ticks in Session Properties — the form\'s own note beside them (a ticked key is granted now and works once the vault opens), never a refusal; the row\'s Automation keys door opens the Vault window, where it unlocks']],
  'src/lib/vault-use-row.js': [['Unverified until you unlock the vault — not in use until then', 'label', 'the «谁可以用…» row\'s locked-read note (lane vault-use-grants r6) — while the vault is locked the chips are greyed and the members listed «unverified», shown as a field-side note while the person is at the Vault window (the run door still refuses with vault_locked and its own words); not a background refusal the two-facts rule governs'],
    ['The vault is locked — who may use it could not be read just now', 'label', 'B-f212 (主开发 r365): the «谁可以用…» dialog\'s note when its own background read of the row met a locked vault — the dialog keeps the row as last read and SAYS so while the person is in it, at the Vault window whose Unlock… is beside it; a field-side note on what the dialog shows, not a background refusal the two-facts rule governs']],
  // int331 seam — sites from lanes that landed after this census's base (.326): relay status words, the provider-config save verdict,
  // and the 使用失败 For-you card's count/hint detail — all LABELS/status, not the tool-refusal sentences the two-facts rule (decision 5) targets
  // lane wake-approve-card r8: a DECIDED card's end in words — a vault ask the lock settled (resolvedBy 'vault_locked') reads its
  // outcome on its record; the lock itself is told by the vault's own For-you item and strip (their rows), so this is a LABEL
  'src/foryou-actions.js': [
    ['The vault is locked — waiting on it: {who}', 'foryou', 'the LEGACY row of the For-you item a hub up to 2.369.426 filed (STORED_WORDS_LEGACY — B-627b, 主开发 r6629): the page still draws an item stored before the flat form; the item IS the telling and says where to unlock'],
    ['the vault locked before it was answered', 'label', 'a settled card\'s outcome words (settledWords — resolvedBy vault_locked): the record of an ask the lock ended, never a refusal sentence; the lock\'s own For-you item says who was told and where to unlock'],
  ],
  'src/lib/user-todos-row.js': [
    ['the vault locked before it was answered', 'label', 'the same outcome words on the tray row / the For-you window (resolvedByText) — a record\'s end, the lock told by its own item'],
  ],
  'src/routes/providers.js': [
    ['the vault first — the provider’s key is kept there', 'label', 'the provider wizard\'s own save / new-key verdict while the person is in the dialog (lane lg-providers U1) — a field verdict on a press, not a background tool refusal'],
  ],
  'src/server/provider-spawn.js': [
    ['the vault is locked — unlock it to start a conversation on', 'carried', 'the provider spawn road\'s refusal in the create\'s own error (lane lg-providers U2): the key read went through the vault, whose blocked() puts it on THE STRIP, which says both', { via: 'src/lib/vault-unlock.js' }],
  ],
  'src/provider-test-model.js': [
    ['Unlock the vault first — the provider’s key is kept there', 'label', 'the provider Test\'s refusal words on a person\'s press in the wizard or the roster (lane lg-providers U4) — a verdict shown where the person pressed, not a background tool refusal'],
  ],
  'src/model-providers.js': [
    ['Unlock the vault first', 'label', 'the provider-config dialog\'s own save-time verdict shown while the person is in the dialog (lane provider-record) — a field verdict, not a background tool refusal (the two-facts rule is for refusals)'],
  ],
  'src/vault-inventory.js': [
    // lane conversations-archive-verb → lane vault-key-row-compact: the 使用失败 notice's HEAD says who · the key · the verb; its CAUSE line
    // (one per cause) says the reason + the door — the locked cause says WHERE in a person's words (Unlock…), ONE line shared by the
    // named card and the nameless one (a use refused before any key was picked)
    ['The vault is locked — Unlock… at the top of the page', 'foryou', 'THE 使用失败 For-you card\'s locked CAUSE line (useFailCard, lanes conversations-archive-verb / vault-key-row-compact): under the head «<who> used “<key>” for “<verb>” — refused» — the vault is locked, and the door'],
  ],
  'src/lib/mobile-nav.js': [['Vault locked', 'label', 'the phone bar\'s ⋯ row for the FOLDED lock chip (lane phone-titlebar-title) — the chip\'s own two words; its press is the chip\'s (THE unlock dialog), and the chip\'s title / the strip say the facts; and (r3) the ⋯\'s own name «More — Vault locked» while it stands in for a folded ⚙ and wears ⚙\'s lock (vault-locked-loud) — a button\'s name, the strip and the For-you item say the facts', { count: 2 }]],
  'src/lib/pod-update.js': [
    ['This pod was updated on {date}. Unlock the vault, then resume the conversations.', 'label', 'row B-079b U7 (主开发 r7872, memo state 8): the ONE strip after a restart nobody pressed — it names the order of the person\'s two acts after the update; the vault\'s own strip (place 1) stands beside it with the facts and its Unlock…'],
    ['Unlock the vault (the second password)', 'label', 'row B-079b U4: the restart\'s COST, read in its consent dialog BEFORE the restart — after it the vault is locked; a forecast, not a refusal (at the restart the strip and the For-you item tell, with their Unlock…)'],
  ],
  'src/lib/vault-unlock.js': [
    ['The vault is locked — {n} waiting on it', 'person', 'THE STRIP (place 1) — how many the lock stopped; its Unlock… button beside the words'],
    ['device links, the relay and account switching are waiting', 'person', 'THE STRIP before anything was stopped (place 1)'],
    ['Vault locked — click to unlock', 'person', 'the lock chip\'s title (taskbar + phone nav) + the ⚙ button\'s title (lane vault-locked-loud, int332) — each is the door', { count: 2 }],
    ['Vault locked', 'label', 'the lock chip\'s own two words and the toast confirming a person\'s own lock act (row B-3dc8 P2 U3: and its form with paired frontends pinned — how many keep working, one press to their list) — the chip\'s title says the facts', { count: 3 }],
    ['Unlock the vault', 'label', 'the unlock dialog\'s own title — the dialog IS where a person unlocks it'],
  ],
  // lane vault-paste-request: the paste box's own state line INSIDE its For-you item (and the ⑥ dialog's verdict) — a field verdict
  // while the person is at the box, its 解锁… button beside it (the box IS the For-you item: the telling and the door in one place)
  'src/lib/vault-file-words.js': [['The vault is locked — unlock it, then save', 'label', 'lane lg-vault-file: the Vault window\'s file dialogs (添加 › 文件…, and U3a\'s «Decrypt and store…») say it in their error line — the window\'s own head carries the 解锁… door beside them']],
  'src/lib/vault-otp-field.js': [['The vault is locked, so its two-step codes cannot be read', 'label', 'lane vault-2fa-pick: the two-step field\'s OWN list says a locked vault in its state line with THE Unlock… button beside the words (the door; the list reads again after it) — a field state, never «could not be read»']],
  'src/lib/vault-paste-box.js': [['The vault is locked — unlock it, then save', 'label', 'the paste box\'s state line inside its For-you item (its 解锁… button beside the words — the door), the refusal said in the same line, and 「其他密钥或密码…」\'s save-time verdict — a field verdict while the person is in the box, not a background refusal (lane vault-entry-description: + the words rule\'s refusals — the box and the Vault window\'s Edit…)', { count: 4 }],
    // lane login-request-card, the use door's cure (主开发 12:17Z): «Use a login you already saved…» on a LOCKED vault says so — never «none saved»
    ['The vault is locked — unlock it to pick one of its saved logins.', 'label', 'the use-a-login pick\'s empty list said for what it is: a field verdict in the card while the person is in it, its «Unlock the vault» button beside the words — the door'],
    ['Unlock the vault', 'label', 'that button itself — the unlock door on the card (THE unlock dialog, showUnlock), its words the door\'s name']],
  'src/server/vault-hooks.js': [
    ['The vault locked after a restart', 'foryou', 'THE FOR-YOU ITEM after a restart (place 2) — the item IS the telling'],
    ['The vault is locked — agents that need a credential will be refused until you unlock it', 'foryou', 'THE FOR-YOU ITEM the moment it locks (lane vault-locked-loud, int332) — the item IS the telling; the door sentence follows'],
    ['The vault is locked — enter the second password to unlock.', 'foryou', 'THE FOR-YOU ITEM\'s stable text (place 2)'],
    ['The vault is locked — waiting on it: {who}', 'foryou', 'THE FOR-YOU ITEM naming who the lock stopped (place 2) — the sentence a hub up to 2.369.426 filed (B-627b: its legacy row)'],
    ['The vault is locked — what waits on it is listed below', 'foryou', 'THE FOR-YOU ITEM\'s head since B-627b (主开发 r6629): one line a waiter below it — the item IS the telling; where to unlock follows'],
    ['signed out: the vault was locked', 'label', 'a WebSocket close reason — the page goes to its sign-in, a person never reads it'],
  ],
  'data/bin/vibespace-vault': [['LOCKED — every stored credential stays sealed', 'agent', 'THE CLI EXIT TEXT (place 3): `vibespace-vault status` while locked']],
  'data/bin/vibespace-api': [['the vault locked ⇒ every call answers vault_locked', 'agent', 'THE CLI EXIT TEXT (place 3): vibespace-api\'s usage on exit 3']],
  // row B-5418: what one of a team may use, and what the person sees of it — a list names what cannot be told now; the refusal of a give or a take is agentWords (src/server/team-gives.js)
  'data/bin/vibespace-team': [['the vault is locked', 'label', '`show --use`, a list that is read: the reason in brackets why the things of one door are not on it now; nothing was asked for and nothing was refused']],
  'src/server/team-gives.js': [['the vault is locked', 'label', 'the same reason in brackets, behind «no such thing»: which doors could not be asked for a thing of that name; a give or a take that the lock itself stopped answers with agentWords']],
  'src/lib/team-uses.js': [['the vault is locked', 'label', 'the team\'s page, a member\'s list that is read: the reason why what is in the vault is not on it now; the strip at the top of the page has the press']],
  'src/lib/team-words.js': [['The vault is locked. Unlock it first.', 'label', 'the answer to the person\'s own press on the team\'s page (take a share away), in its toast: a field verdict while the person is at the door, not a background refusal']],
  'data/bin/pty-wrapper.js': [['waiting for the vault to be unlocked — retrying in', 'both', 'THE PTY-WRAPPER WAIT (place 4): a remote conversation\'s terminal while its link waits for the vault']],
  'src/lib/chat-status-bar.js': [
    ['This session waits for the vault', 'person', 'THE DEVICE CARD (place 5): a remote session\'s status chip tip'],
    ['waiting for the vault to be unlocked', 'label', 'the device card\'s chip words — its tip (the row above) says the facts'],
    ['the vault is locked', 'match', 'recognises a link error that is the vault (the chip above words it)'],
  ],
  'src/lib/session-card.js': [
    ['This session waits for the vault', 'person', 'THE DEVICE CARD in the sidebar (place 5): the remote session card\'s chip tip'],
    ['waiting for the vault to be unlocked', 'label', 'the sidebar card\'s chip words — its tip (the row above) says the facts'],
  ],
  // lane vault-job-approval (L2): a Background job waiting for its vault values — the job card's wait words, its ONE door beside them (Unlock…)
  'src/lib/jobs-panel.js': [['waiting for the vault to be unlocked', 'label', 'the job card\'s wait words — the Unlock… button beside them is where a person unlocks (src/lib/jobs-panel.js vaultLine)']],
  'src/lib/plugins-ui.js': [[K1N, 'person', 'THE RELAY CARD (place 6) and the voice plugin\'s chip', { count: 2 }], ['the shared token waits for the vault', 'label', 'the relay-identity line\'s own status — the shared relay token waits for the vault to unlock before it knocks (lane relay-token-per-instance); a status word, not a tool refusal'], ['waits for the vault (sent once it is unlocked)', 'label', 'the Relay identity dialog\'s knock-status word for the locked state (lane relay-token-per-instance) — a status, never an instruction to unlock'], ['Plugin Git credential (the vault is locked — unlock it at the top of the page)', 'label', 'the Install plugin… dialog\'s credential OPTION (B-3b8e): a field-side state shown while the person is in the dialog, naming the door (the page\'s top strip) — the strip and the vault\'s For-you item say the two facts; not a background refusal']],
  'src/lib/sidebar-rail.js': [[K1N, 'person', 'THE RELAY CARD on the rail (place 6): Public URLs while the relay\'s token is sealed', { count: 2 }]],
  'src/lib/channels-panel.js': [[K1N, 'person', 'THE CHANNELS CARD (place 7): an account whose sign-in the locked vault keeps closed (its Unlock button beside it)', { count: 2 }]],
  'src/channel-caps.js': [
    ['the vault is locked — For you names what waits on it; Unlock… there', 'person', 'B-5ab4 step 3A U2 (lane lg-providers): the account card says why the earlier-messages walk waits — For you names it, Unlock… there (zh / ja)'],
    [K1N, 'person', 'the channels card\'s reply line and its health words (place 7)', { count: 2 }],
    ['vault locked', 'label', 'the account header\'s two-word state chip — its card line (the row above) says the facts'],
    ['the vault is locked', 'label', 'B-5ab4 step 3A U2\'s cure (主开发 r7958): the walk line\'s cause ON a card whose own vault line above it tells and offers Unlock… — the way is said once there; B-7169: the line of what was missed earlier, on that same card', { count: 2 }],
  ],
  'src/lib/channel-words.js': [[K1N, 'person', 'a channel account\'s health words (the panel)']],
  'src/integration-registry.js': [[K1N, 'person', 'an integration row whose sign-in is sealed']],
  'src/lib/key-file-words.js': [[K1N, 'person', 'a store whose key the locked vault keeps closed (the key-file law\'s words)']],
  // lane kernel-asset-credential: a kernel that is a release asset of the plugin's own repository needs the Plugin Git credential —
  // the vault locked refuses its download by name (vault_locked): the engine card's kernel line, the refusal itself
  'src/lib/browser-build-model.js': [[K1N, 'person', 'the engine card\'s kernel line (Change build… / Settings) when the kernel\'s download was refused vault_locked']],
  'src/server/engine-distribution.js': [['the Plugin Git credential is sealed in the locked vault', 'person', 'the kernel download\'s refusal after its anonymous try was refused (round 2: the credential is optional — the engine record\'s failure, the card, a first use\'s / the fleet\'s For-you detail)']],
  'src/lib/manage-agents.js': [[K1N, 'person', 'the accounts window\'s key-unreadable reason'], ['The vault is locked — this key can take conversations once you unlock it', 'label', 'B-d578 F3b: «Members & placement…»\'s fallback list — the word beside a key\'s row while the vault is locked (the person\'s own dialog: its press says it again, the vault\'s own Unlock… is in the same window\'s reach)']],
  'src/lib/oat-shape-dialog.js': [[K1N, 'person', 'the guided door\'s answer to a locked vault (lane oat-add-door: its Unlock… door rides the toast)']],
  'src/lib/oauth-connect-row.js': [[K1N, 'person', 'an OAuth plugin row whose sign-in is sealed — its Unlock note, a Connect and a Disconnect refused while locked (B-1e9a cure)', { count: 3 }]],
  'src/lib/vault-reveal.js': [[K1N, 'person', 'the Vault window\'s reveal refused while locked']],
  'src/voice-model.js': [[K1N, 'person', 'voice input while the Dropline sign-in is sealed']],
  'src/lib/vault-window.js': [['The vault is locked — Unlock… shows what it holds', 'person', 'the Vault window\'s own note (its header\'s Unlock… is the door)']],
  'src/lib/machine-desktop.js': [['The vault is locked — unlock it to sign in automatically', 'person', 'the machine desktop\'s sign-in form and toast — the owner\'s own words (test-desktop-signin pins them) WITH the two facts beside them', { count: 2, with: TAIL }]],
  'src/lib/account-wall-words.js': [['The vault is locked — ', 'person', 'lane account-reset-door: ⟳ / Refresh all / a reset claim refused by a locked vault — ONE sentence per cause with its count, its Unlock… door in the toast itself', { count: 2 }]],
  'src/account-pool-auto.js': [['the vault is locked — its long-lived token is kept', 'person', 'the pool notice\'s reason for a member whose long-lived token the locked vault keeps out of its folder (lane pool-silent-members acceptance r2: never «re-login»)', { count: 2 }],
    ['the vault is locked — their long-lived tokens are kept', 'person', 'the same reason said for many (UNPLACEABLE_PLURALS, 主开发 r8373: the plural sentence named literally)']],
  'src/accounts.js': [['the stored keys open after the owner unlocks it', 'both', 'an account key the locked vault keeps closed — a person\'s dialog and an agent\'s CLI read it']],
  'src/server/channels-engine.js': [
    ['this account\'s sign-in opens after the owner unlocks it on this instance', 'both', 'a refresh of an account the locked vault keeps closed'],
    ['this account\'s sign-in opens after the owner unlocks the vault on this instance', 'both', 'an account\'s health «how to fix» (the agent\'s CLI and the panel)'],
    ['the vault is locked', 'match', 'recognises a sign-in read the vault refused (its state becomes vault-locked)'],
  ],
  'src/server/dropline-client.js': [
    ['the Dropline sign-in opens after the owner unlocks it', 'both', 'the voice pair\'s sign-in sealed'],
    ['the vault is locked', 'match', 'recognises the sealed pair\'s refusal (its own error, the row above, says both)'],
  ],
  'src/server/dropline-oauth.js': [['the Dropline sign-in opens after the owner unlocks it', 'both', 'a Dropline Connect refused while its sealed tokens file is locked (B-1e9a cure — the card words it with its own sentence)']],
  'src/server/desktop-access.js': [['the vault is locked — unlock it first', 'both', 'a person\'s remember-sign-in door refused (the page words it with machine-desktop\'s sentence)']],
  'src/job-notice.js': [
    ['waiting for the vault — it is locked; the owner has the unlock item', 'agent', 'a service\'s publish notice to its agent (the agent is told the owner already has it)'],
    ['vault is locked', 'match', 'recognises a publish that failed on the vault'],
  ],
  'src/agent-tool-rules.js': [
    ['a LOCKED vault has already told the user what waits on it', 'agent', 'the vibespace-vault tool rule\'s why'],
    ['Check whether the vault is locked', 'label', 'the name of the `vibespace-vault status` verb in the tool list — no state, no refusal'],
  ],
  'src/vault-blocked.js': [['the vault is locked — ', 'agent', 'THE words toward an agent (AGENT_WORDS / agentWords — every agent door\'s vault_locked): judged with its own TOLD clause and a caller\'s where (④ checks every caller)', { count: 2, expand: { '${TOLD}': 'TOLD', '${what}': 'a person unlocks it on this instance\'s page' } }]],
  'src/channels/index.js': [['the vault is locked', 'match', 'recognises a sign-in the vault keeps closed (its words are agentWords below)']],
  'src/routes/vault.js': [['unlock the vault', 'label', 'the PURPOSE word of a bearer\'s refused knock on the unlock door (its vault-use line) — no reader acts on it']],
  'src/server/integration-store.js': [['a person unlocks the vault on the page', 'log', 'the integrations journal line for a row the locked vault keeps closed (once per transition)']],
  'src/plugins/frp.js': [
    ['the relay token opens after the owner unlocks it', 'carried', 'the relay\'s refusal in its own error and journal', { via: 'src/lib/plugins-ui.js' }],
    ['frpc starts without the shared relay token (the vault is locked)', 'log', 'the journal line when the lock starts frpc without the shared token (lane frp-token-proof) — the status (relay.restartAtUnlock) and, if the relay drops it, the For-you item say it to the owner'],
  ],
  'src/relay-token.js': [['because the vault was locked when it started', 'foryou', 'THE DROPPED-LOGIN For-you item\'s detail (lane frp-token-proof): the frp plugin\'s item IS the telling; the door — the second password, or the relay token again']],
  'src/job-model.js': [['which opens after the vault is unlocked (Unlock… at the top of the page)', 'foryou', 'THE FOR-YOU COPY of a job press refused because its folder\'s storage opens after the unlock (REFUSED_STORAGE_WORDS.vault_locked, 主开发 r8170 (3), lane nl-mounts) — the item IS the telling; the door: Unlock… at the top of the page']],
  // B-864f: a session folder on a mount that waits for the vault — the hub's refusal text, the pace's reason clause, the boot offer
  'src/server/cwd-wait.js': [['the vault is locked — the folder ', 'log', 'B-864f: the hub\'s refusal message for a folder on a mount that waits for the vault (its console line, telemetry, what an older page prints); the page words it itself (session-lifecycle folderWords) and never shows this text']],
  'src/lib/plugin-news-ui.js': [['the vault is locked; VibeSpace looks again once it is open', 'label', 'row B-44c1: the reason clause of a plugin\'s row when its source needs the saved credential («Could not look for a new version: …»); nothing waits for the person, the look runs again by itself once the vault opens; the strip at the top of the page says where to unlock'],
    ['the vault is locked — For you names what waits on it; Unlock… there', 'person', 'row B-44c1: the same clause in the Update dialog («Could not read what changed: …», with «Try again»), and on the row while looking by itself is switched off']],
  'src/lib/resume-pacer.js': [['its folder waits for the vault', 'label', 'B-864f: one reason clause inside the bulk resume\'s failure line, for a conversation that is not a local chat resume; the strip at the top of the page says where to unlock and For you names what waits on it']],
  'src/lib/layout.js': [['The vault is locked: a conversation whose folder is on a machine or a storage mount waits for it', 'label', 'B-864f: the boot resume-all offer while locked — its own confirm «Unlock and resume all n» is the door beside these words (the unlock dialog opens first, the resumes follow its close)']],
  'src/key-file.js': [['the vault is locked — ', 'carried', 'the key-file law\'s refusal in a store\'s own error (key-unreadable:vault_locked)', { via: 'src/lib/key-file-words.js' }]],
  'src/secret-box.js': [['the vault is locked — ', 'carried', 'the at-rest cipher\'s refusal (key-unreadable:vault_locked)', { via: 'src/lib/key-file-words.js' }]],
  'src/server/sealed-json.js': [['the vault is locked — ', 'carried', 'a sealed JSON file (the voice pair) read while locked', { via: 'src/voice-model.js' }]],
  'src/agentd/attach-cli.js': [["the hub's signature waits for the vault", 'log', 'lane lg-remote-hardening (unit 5\'s cure): the attach child\'s own log line on the device — its exit 7 is the pty wrapper\'s vault wait, which says the owner has been told and where to unlock']],
  'src/server/host-tokens.js': [['the vault is locked — the link token of ', 'carried', 'a device link token read while locked — the link\'s session error', { via: 'src/lib/chat-status-bar.js' }],
    ['until the vault is locked and unlocked', 'log', 'B-574d (lane nl-paired, r5047): the journal line of this hub\'s key that could not be sealed into the vault — said once; a lock and an unlock try it once more'],
    ['the vault is locked — this hub\'s own key opens after ', 'carried', 'lane lg-remote-hardening (D3 half b): the hub\'s own key read while locked — the device link\'s session error (vault_locked), worded by the chat\'s status chip like the link token\'s', { via: 'src/lib/chat-status-bar.js' }]],
  'src/dial-session-bridge.js': [['the vault is locked', 'carried', 'the dial bridge\'s session-error fallback (the status bar recognises it)', { via: 'src/lib/chat-status-bar.js' }]],
  'src/session-schema.js': [['WAITS for the vault', 'label', 'a session field\'s note for engineers (the schema census) — nobody reads it in the product']],
  'src/server/piped-auth.js': [['the vault was locked', 'log', 'the separation\'s B3b-2: the reason the piped hub\'s revoke line carries to the interface on a vault lock — the interface\'s journal line names it; no person reads it (a lock signs every login out, and the page says why)']],
  'src/server/vault-run-door.js': [['the vault locked (', 'log', 'the run door\'s journal lines when a lock stops a run, and when it ends the scrubber of a run that waited for its end (主开发 r1919 (1)) — the agent\'s answer is vault_locked\'s words', { count: 2 }]],
  'src/server/vault-use-grants.js': [['the vault is locked — unlock it (验证是你) to change who may use a stored value', 'label', 'the Vault window\'s «谁可以用…» picker save (POST /api/vault/use-grants) answered while the person is at the door — a field verdict (round 4 item 4: a locked vault refuses the write by name, never a mac:null row), not a background refusal']],
};
const SEVEN = [
  ['the strip', 'src/lib/vault-unlock.js', 'The vault is locked — {n} waiting on it'],
  ['the For-you item', 'src/server/vault-hooks.js', 'The vault is locked — waiting on it: {who}'],
  ['the CLI exit text', 'data/bin/vibespace-vault', 'LOCKED — every stored credential stays sealed'],
  ['the pty-wrapper wait', 'data/bin/pty-wrapper.js', 'waiting for the vault to be unlocked — retrying in'],
  ['the device card', 'src/lib/chat-status-bar.js', 'This session waits for the vault'],
  ['the relay card', 'src/lib/plugins-ui.js', K1N],
  ['the channels card', 'src/lib/channels-panel.js', K1N],
];
const EXTRA = { 'data/bin/vibespace-vault': ['LOCKED — every stored credential stays sealed'] };   // a site the phrase does not catch (the CLI's own state word)

// ── THE SITES: acorn over every tracked source file ──
const tracked = execFileSync('git', ['ls-files', 'src', 'data/bin', 'server.js'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter((f) => !/\/i18n-(zh|ja)\.js$/.test(f) && !/vibespace-agentd\.js$/.test(f));
const isJs = (f, text) => /\.(c|m)?js$/.test(f) || /^#!.*\bnode\b/.test(text);
function sitesOf(text, rel) {
  const out = [];
  let ast;
  const esm = /^\s*(import|export)\b/m.test(text);
  try { ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: esm ? 'module' : 'script', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true }); }
  catch (e) { return { error: `${rel}: ${e.message}` }; }
  const lines = text.split('\n');
  const seen = new Set(), skip = new Set();
  const push = (n, site) => { if (seen.has(n.start)) return; seen.add(n.start); out.push(site); };
  const T_CALLS = new Set(['t', 'tr', 'tc', 'i18nKey']);
  const isWords = (s) => typeof s === 'string' && /\s/.test(s.trim());   // a sentence, not a code ('vault_locked' mapped to itself)
  const wordsOf = (v) => {   // 'words' or t('words') — agentWords(...) is judged by ④
    const w = v && v.type === 'Literal' ? v : v && v.type === 'CallExpression' && v.callee.type === 'Identifier' && T_CALLS.has(v.callee.name) && v.arguments[0] && v.arguments[0].type === 'Literal' ? v.arguments[0] : null;
    return w && isWords(w.value) ? w : null;
  };
  const visit = (n) => {
    if (!n || typeof n.type !== 'string' || skip.has(n)) return;
    // STRUCTURE: the words a `vault_locked:` / `'vault-locked':` key or a `case 'vault-locked':` hold are a site, phrase or not
    if (n.type === 'Property' && STATE_KEYS.has(n.key && (n.key.name || n.key.value))) { const w = wordsOf(n.value); if (w) push(w, { kind: 'string', words: w.value, line: w.loc.start.line, lineText: lines[w.loc.start.line - 1] }); }
    if (n.type === 'SwitchCase' && n.test && STATE_KEYS.has(n.test.value)) for (const c of n.consequent) { const w = c.type === 'ReturnStatement' ? wordsOf(c.argument) : null; if (w) push(w, { kind: 'string', words: w.value, line: w.loc.start.line, lineText: lines[w.loc.start.line - 1] }); }
    if (n.type === 'Literal' && typeof n.value === 'string' && PHRASE.test(n.value)) push(n, { kind: 'string', words: n.value, line: n.loc.start.line, lineText: lines[n.loc.start.line - 1] });
    else if (n.type === 'Literal' && n.regex && PHRASE.test(n.regex.pattern)) push(n, { kind: 'regex', words: n.regex.pattern, line: n.loc.start.line, lineText: lines[n.loc.start.line - 1] });
    else if (n.type === 'TemplateLiteral') {   // the template's OWN words decide (a literal inside one of its expressions is its own site); judged with its expressions' source
      const own = n.quasis.map((q) => q.value.cooked).join('${…}');
      const w = n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? '${' + text.slice(n.expressions[i].start, n.expressions[i].end) + '}' : '')).join('');
      if (PHRASE.test(own)) push(n, { kind: 'template', words: w, line: n.loc.start.line, lineText: lines[n.loc.start.line - 1] });
    }
    else if (n.type === 'CallExpression') { const c = n.callee; const name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null; if (name === 'agentWords') { push(n, { kind: 'agentWords', words: n.arguments[0] && n.arguments[0].type === 'Literal' ? String(n.arguments[0].value) : n.arguments.length ? null : '', line: n.loc.start.line, lineText: lines[n.loc.start.line - 1] }); if (n.arguments[0]) skip.add(n.arguments[0]); } }   // its WHAT is judged by ④, never a site of its own
    for (const k of Object.keys(n)) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(ast);
  return { sites: out };
}
// ONE PARSE A FILE (B-7e49, 主开发 r2508): the census runs nine times (the real tree, seven patched copies, the zh mutant) and each
// census acorn-parsed every one of the 74 files again. The sites a file's text yields are a PURE function of (file, text), so they are
// kept by the file and then by the text OBJECT (two levels: V8 keeps a string's hash on the string — a joined key would re-hash the
// whole text at every look) and handed on: a patched copy re-parses only the file it patched. What each census JUDGES is untouched.
const SITES_MEMO = new Map();   // rel → Map(text → { sites } | { error })
let parses = 0;
// …and so is the prefilter's answer (is it JS, does it word a locked vault at all): over the 1 323 tracked files, nine times, it was
// 0.7 s of one regex in the profile — kept by the same two levels
const WORDS_MEMO = new Map();   // rel → Map(text → boolean)
function wordsAtAll(rel, text) {
  let m = WORDS_MEMO.get(rel); if (!m) WORDS_MEMO.set(rel, m = new Map());
  let v = m.get(text); if (v === undefined) m.set(text, v = !!(isJs(rel, text) && (PHRASE.test(text) || /agentWords\(/.test(text) || EXTRA[rel])));
  return v;
}
function sitesOfOnce(text, rel) {
  let m = SITES_MEMO.get(rel); if (!m) SITES_MEMO.set(rel, m = new Map());
  let r = m.get(text); if (!r) { parses++; m.set(text, r = sitesOf(text, rel)); }
  return r;
}
/** THE CENSUS over `files` (rel → text) and the dictionaries → { red: [...], sites, rows } */
function census(files, dicts) {
  const red = [], sites = [], judged = new Map();
  for (const [rel, text] of files) {
    if (!wordsAtAll(rel, text)) continue;
    const r = sitesOfOnce(text, rel);
    if (r.error) { red.push('UNPARSED ' + r.error); continue; }
    for (const s of r.sites) sites.push({ rel, ...s });
    for (const needle of EXTRA[rel] || []) { const i = text.indexOf(needle); if (i < 0) red.push(`${rel}: the named site «${needle}» is gone`); else { const line = text.slice(0, i).split('\n').length; const lt = text.split('\n')[line - 1]; sites.push({ rel, kind: 'extra', words: lt, line, lineText: lt }); } }
  }
  const says = (cls, w) => {
    const told = cls === 'person' ? P_TOLD.test(w) : cls === 'agent' ? A_TOLD.test(w) : cls === 'both' ? P_TOLD.test(w) || A_TOLD.test(w) : true;
    const where = cls === 'person' || cls === 'foryou' ? P_WHERE.test(w) : cls === 'agent' ? A_WHERE.test(w) : cls === 'both' ? P_WHERE.test(w) || A_WHERE.test(w) : true;
    return { told, where };
  };
  for (const s of sites) {
    if (s.kind === 'agentWords') {   // ④ the agent's words: the WHAT names where (the TOLD clause is the function's)
      if (s.rel === 'src/vault-blocked.js') continue;   // its own definition / default
      if (s.words == null || (s.words && !A_WHERE.test(s.words))) red.push(`${s.rel}:${s.line}: agentWords(${JSON.stringify(s.words)}) does not say WHERE a person unlocks it (${A_WHERE})`);
      continue;
    }
    const rows = (ROWS[s.rel] || []).filter(([needle]) => s.words.includes(needle));
    if (!rows.length) { red.push(`${s.rel}:${s.line}: a ${s.kind} wording a locked vault has no row — «${s.words.slice(0, 120)}» (classify it: person / agent / both / foryou, or carried / label / match / log with why)`); continue; }
    const row = rows.sort((a, b) => b[0].length - a[0].length)[0];
    const [needle, cls, why, o = {}] = row;
    judged.set(row, (judged.get(row) || 0) + 1);
    if (!CLASSES.includes(cls)) { red.push(`${s.rel}: «${needle}» has no class (${cls})`); continue; }
    if (['label', 'match', 'log', 'carried'].includes(cls) && String(why).length < 40) red.push(`${s.rel}: «${needle}» is ${cls} without a 40-character why`);
    if (cls === 'match' && s.kind !== 'regex' && !/\.test\(|\.includes\(|===|match\(/.test(s.lineText)) red.push(`${s.rel}:${s.line}: «${needle}» is a match row but the site is words, not a test`);
    if (cls === 'carried') { const via = ROWS[o.via] || []; if (!via.some(([, c]) => ['person', 'agent', 'both'].includes(c))) red.push(`${s.rel}: «${needle}» is carried via ${o.via}, which says no sentence of its own`); }
    if (!['person', 'agent', 'both', 'foryou'].includes(cls)) continue;
    if (o.with && !s.lineText.includes(o.with)) { red.push(`${s.rel}:${s.line}: «${needle}» must stand WITH «${o.with}» on its line`); continue; }
    let w = s.kind === 'extra' ? s.lineText : s.words + (o.with ? ' ' + o.with : '');
    for (const [k, v] of Object.entries(o.expand || {})) w = w.split(k).join(v === 'TOLD' ? VB.TOLD : v);   // a template's own parts, as they run
    const f = says(cls, w);
    if (!f.told || !f.where) red.push(`${s.rel}:${s.line}: a ${cls} sentence must say ${!f.told ? 'that the owner has been told' : ''}${!f.told && !f.where ? ' and ' : ''}${!f.where ? 'where to unlock' : ''} — «${w.slice(0, 160)}»`);
    // a person's words in the other languages: the same two facts
    if ((cls === 'person' || cls === 'both' || cls === 'foryou') && dicts) for (const [lang, d, told, where] of [['zh', dicts.zh, /待你处理/, /解锁|第二密码/], ['ja', dicts.ja, /あなた宛て/, /解除|第二パスワード/]]) {
      if (!Object.prototype.hasOwnProperty.call(d, s.words)) continue;
      const tw = d[s.words] + (o.with ? ' ' + (d[o.with] || '') : '');   // a sentence WITH its tail is judged whole
      if ((cls !== 'foryou' && !told.test(tw)) || !where.test(tw)) red.push(`${s.rel}: the ${lang} words of «${s.words.slice(0, 60)}» lose a fact — «${tw.slice(0, 80)}»`);
    }
  }
  for (const [rel, rows] of Object.entries(ROWS)) for (const row of rows) { const n = judged.get(row) || 0, want = (row[3] && row[3].count) || 1; if (n !== want) red.push(`${rel}: the row «${row[0].slice(0, 60)}» judges ${n} site(s), declared ${want} — ${n ? 'move the count' : 'a dead row: retire it'}`); }
  for (const [name, rel, needle] of SEVEN) { const row = (ROWS[rel] || []).find(([n]) => n === needle); if (!row || !['person', 'agent', 'both', 'foryou'].includes(row[1])) red.push(`${name} (${rel}) is not a row that SAYS the two facts`); }
  return { red, sites };
}

const VB = require(path.join(REPO, 'src/vault-blocked.js'));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES = new Map(tracked.map((f) => [f, read(f)]));
const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
const ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
const DICTS = { zh, ja };

console.log('① ② ③ ④ THE CENSUS — every site wording a locked vault, its row, its two facts');
const C = census(FILES, DICTS);
const byCls = {}; for (const s of C.sites) { const row = (ROWS[s.rel] || []).find(([n]) => s.words && s.words.includes(n)); const c = s.kind === 'agentWords' ? 'agentWords' : row ? row[1] : '?'; byCls[c] = (byCls[c] || 0) + 1; }
ok(C.sites.length >= 50 && !C.red.length, `${C.sites.length} sites in ${new Set(C.sites.map((s) => s.rel)).size} files, every one a row — ${Object.entries(byCls).map(([k, v]) => `${k} ${v}`).join(' · ')} — every person / agent sentence says the owner has been told AND where to unlock (zh / ja too)`, C.red);
ok(verdictOf(SEVEN.every(([, rel, needle]) => (ROWS[rel] || []).some(([n, c]) => n === needle && c !== 'label'))), `the seven places r1 named (${SEVEN.map(([n]) => n).join(' · ')}) are rows that say both — none exempt`);
ok(gateOf(A_TOLD.test(VB.AGENT_WORDS)) && gateOf(A_WHERE.test(VB.AGENT_WORDS)) && gateOf(A_TOLD.test(VB.agentWords('x'))) && verdictOf(/do not ask them to unlock it/.test(VB.TOLD)), 'the agent\'s words (src/vault-blocked.js): AGENT_WORDS says both; agentWords(what) appends the TOLD clause — every caller names where (④ above)');

console.log('⑤ MUTANTS — the census over a patched copy of the text (in memory), each RED');
const patched = (rel, from, to) => { const t = FILES.get(rel); const n = t.split(from).length - 1; const m = new Map(FILES); m.set(rel, t.replace(from, to)); return { n, files: m }; };
const muts = [
  ['a NEW hand-written locked sentence (a card that just says it is locked)', patched('src/lib/channels-panel.js', "const vaultLine = (a) =>", "const lockedNote = () => 'the vault is locked — try again later';\nconst vaultLine = (a) =>"), /has no row/],
  ['the channels card without its TOLD (For you)', patched('src/channel-caps.js', `case 'vault-locked': return t('${K1}');`, "case 'vault-locked': return t('The vault is locked — unlock it first (Unlock… at the top of the page)');"), /channel-caps\.js.*owner has been told/],
  ['the pty-wrapper wait without its two facts', patched('data/bin/pty-wrapper.js', " (the owner has been told: For you names what is waiting on it; Unlock… at the top of this instance's page)", ''), /pty-wrapper\.js.*must say/],
  ['an agentWords that does not say where', patched('src/routes/vault.js', "VB.agentWords('a person unlocks it on this instance\\'s page')", "VB.agentWords('wait for it')"), /agentWords\("wait for it"\)/],
  ['the strip\'s row retired (a dead row / an unclassified site)', patched('src/lib/vault-unlock.js', 'waiting on it (For you names them)', 'held by it (For you names them)'), /dead row|has no row/],
  ['a vault_locked word map reworded without the phrase (found by its key)', patched('src/routes/automation.js', "vault_locked: VB.agentWords('every automation waits until a person unlocks it on this instance\\'s page'),", "vault_locked: 'sealed — try later',"), /automation\.js.*has no row/],
  ['the For-you item without where', patched('src/server/vault-hooks.js', "const BLOCKED_TEXT = i18nKey('The vault is locked — waiting on it: {who}. Enter the second password to unlock.');", "const BLOCKED_TEXT = i18nKey('The vault is locked — waiting on it: {who}.');"), /vault-hooks\.js.*where to unlock/],
];
for (const [name, m, want] of muts) { const r = m.n === 1 ? census(m.files, DICTS) : null; ok(m.n === 1 && gateOf(r) && verdictOf(r.red.some((l) => want.test(l))), `MUTANT «${name}»: the patch hits once and the census goes RED${r && r.red[0] ? ' — ' + r.red.find((l) => want.test(l))?.slice(0, 140) : ''}`, r ? r.red : `the patch hit ${m.n} times`); }
const zh2 = { ...zh, [K1]: '保险库已锁定——先解锁' };
const rz = census(FILES, { zh: zh2, ja });
ok(verdictOf(rz.red.some((l) => /the zh words/.test(l))), 'MUTANT «the zh words of the channels card lose For you»: RED (a person reads it in Chinese too)', rz.red.slice(0, 2));

console.log(`  (nine censuses, ${parses} acorn parses: each file once, and each patched copy's one file)`);
console.log('⑥ M3 DOC REFUSAL CENSUS — every login_* code in the 6 docs is in BL.REFUSALS / paste login codes (no invented login_focus_hijacked)');
const BL = require(path.join(REPO, 'src/browser-login.js'));
const P = require(path.join(REPO, 'src/vault-paste.js'));
const PD = require(path.join(REPO, 'src/server/vault-paste-door.js'));
const PASTE_LOGIN_CODES = [...Object.keys(P.WORDS || {}), ...Object.keys(PD.MORE_WORDS || {})].filter((k) => /^login_/.test(k));
const DOC_LIVE = ['docs/agent/browser-manual.md', 'docs/kb-api.md', 'docs/kb-features.md'];
const DOC_HIST = ['docs/changelog-engineering.md', 'docs/kb-bugfix-invariants.md', 'docs/kb-file-structure.md'];
const DOC_ALL = [...DOC_LIVE, ...DOC_HIST];
const DOC_FILES = new Map(DOC_ALL.map((rel) => [rel, read(rel)]));
const HIST_RETIRED = new Set(['login_no_form', 'login_fill_withdrawn']);
function loginDocCensus(docMap) {
  const allowedLive = new Set([...BL.REFUSALS, ...PASTE_LOGIN_CODES]);
  const allowedHist = new Set([...BL.REFUSALS, ...PASTE_LOGIN_CODES, ...HIST_RETIRED]);
  const red = [];
  for (const rel of DOC_ALL) {
    const txt = docMap.get(rel) || '';
    const isLive = DOC_LIVE.includes(rel);
    const lines = txt.split('\n');
    let inCurrent = false;
    lines.forEach((ln, idx) => {
      if (/^(?:##\s+.*2\.369\.(?:38[18]|391)\b|\s*THE PIVOT:.*2\.369\.(?:38[18]|391)\b)/.test(ln)) inCurrent = true;
      else if (/^##\s+/.test(ln)) inCurrent = false;
      const codes = ln.match(/\blogin_[a-z0-9_]+\b/g) || [];
      for (const c of codes) {
        const allow = isLive || inCurrent ? allowedLive : allowedHist;
        if (!allow.has(c)) red.push(`${rel}:${idx + 1}: unknown refusal code «${c}» (not in BL.REFUSALS or paste login codes)`);
      }
    });
  }
  const api = docMap.get('docs/kb-api.md') || '';
  if (/POST \/api\/agent\/browser\/fill-vault[^\n]*\{profile,\s*target,\s*vault\b/.test(api)) {
    red.push('docs/kb-api.md: /fill-vault body documents `vault` instead of `spec`');
  }
  if (/\b403\b[^\n|·→]{0,40}login_in_frame/.test(api) || /\|\s*403\s*\|[^|\n]*`login_in_frame`/.test(api)) {
    red.push('docs/kb-api.md: `login_in_frame` documented under 403 instead of 409');
  }
  if (!/POST \/api\/agent\/browser\/fill-vault[^\n]*\{profile,\s*target,\s*spec\b/.test(api)) {
    red.push('docs/kb-api.md: /fill-vault body must document `{profile, target, spec, ...}`');
  }
  return red;
}
const docRed = loginDocCensus(DOC_FILES);
ok(docRed.length === 0, `6 docs carry 0 invented login_* codes and kb-api matches {profile, target, spec} + 409 login_in_frame`, docRed);
const docMutMap = new Map(DOC_FILES);
docMutMap.set('docs/agent/browser-manual.md', DOC_FILES.get('docs/agent/browser-manual.md').replace('login_form_changed', 'login_focus_hijacked'));
const docMutRed = loginDocCensus(docMutMap);
ok(verdictOf(docMutRed.some((l) => /browser-manual\.md.*login_focus_hijacked/.test(l))), 'MUTANT «login_focus_hijacked in docs/agent/browser-manual.md»: census goes RED by name', docMutRed);
const apiMutMap = new Map(DOC_FILES);
apiMutMap.set('docs/kb-api.md', DOC_FILES.get('docs/kb-api.md').replace('409 `login_in_frame`', '403 `login_in_frame`'));
const apiMutRed = loginDocCensus(apiMutMap);
ok(verdictOf(apiMutRed.some((l) => /login_in_frame.*403/.test(l))), 'MUTANT «403 login_in_frame in docs/kb-api.md»: census goes RED by name', apiMutRed);

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
