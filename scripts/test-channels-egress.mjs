#!/usr/bin/env node
// THE EGRESS CENSUS (docs/design-communication-panel.zh.md §3.1 fence 1; P1a).
//
// §ban-safety's guard (scripts/test-vendor-whitelist.mjs) is scoped to
// Anthropic, so Lark's and Gmail's HTTP never trips it — which is exactly why
// this feature brings its OWN census, written in that suite's shape: an
// ALLOWLIST WITH REASONS, never an absolute ban. The rule:
//
//   Every outbound request constructed anywhere in the server-side tree
//   either targets a host the ADAPTER THAT CONSTRUCTS IT declares
//   (`module.exports.EGRESS` of a file under src/channels/), or hits a
//   `(file, host)` allowlist entry with an explicit reason. A dead allowlist
//   entry fails the suite too ("still holds the call it was allowlisted for —
//   moved/renamed ⇒ update the allowlist").
//
// "Constructs a request" is decided per FILE — a file that holds a request
// primitive (`fetch(` / `http(s).request(` / `http(s).get(` / axios / got /
// undici) — and every `https?://<host>` literal in that file's CODE (whole-line
// comments blanked) is one of its egress claims. Vendor hosts are defined as
// constants far from the `fetch` that uses them (src/gmail-sync.js's
// `TOKEN_URL` is the design's own example), so a ±N-line proximity window —
// the Anthropic guard's shape — would miss most of what this census exists
// for; the vendor guard keeps its shape because it censuses a STRING, this one
// censuses HOSTS. A channel adapter's literals are checked in BOTH directions
// whether or not the file holds a primitive today (an adapter that names a
// host it never uses is a declaration nobody can trust).
//
// Seeded at birth (the design's words) with the two files that already
// constructed these very hosts before the adapters existed — a gate that is
// red on its first commit gets relaxed by the first person who hits it, and a
// relaxed gate protects nothing. The census still catches its reason for
// being: a THIRD vendor host arriving with no decision.
//
// The file list is `git ls-files` through the ONE sanitized git env
// (scripts/git-env.mjs): the tree also holds product-written runtime
// artefacts (a 64 MB rclone under data/bin) and this census reads SOURCE.
// When git cannot answer for this tree the census SKIPS with git's own words,
// never fails (an export/tarball is not an offender).
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { gitEnvFrom } from './git-env.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };

// ── THE RULE, as a function over injected inputs (the controls drive it over
//    synthetic files; the census drives it over the tree) ──────────────────
const PRIMITIVE = /https?\.request\s*\(|https?\.get\s*\(|\b(?:safeFetch|fetch)\s*\(|\bCC\.call\s*\(|\baxios\b|\bgot\s*\(|\bundici\b/; // lane cli-call-timeouts: CC.call (src/cli-call.js, THE ONE CALL every agent CLI makes) IS a request too // safeFetch (lane runtime-floor's belt: src/safe-fetch.js) IS a request
const HOST = /https?:\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)(?=[/:'"`?#\s)\]]|$)/gi;
/** Hosts that are never egress: loopback is not a vendor, and the RFC 2606
 *  reserved names + schema hosts are documentation, not targets. */
const EXEMPT = (h) => /(^|\.)example\.(com|org|net)$|^(www\.)?w3\.org$|^schema\.org$|(^|\.)example$|^localhost$|^\d{1,3}(\.\d{1,3}){3}$/.test(h);
const blankComments = (text) => text.split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l)).join('\n');
const hostsOf = (text) => { const out = new Set(); let m; HOST.lastIndex = 0; while ((m = HOST.exec(text))) { const h = m[1].toLowerCase(); if (!EXEMPT(h)) out.add(h); } return out; };

/**
 * @param files  [{rel, text, egress?: string[]|null, api?: row[]}] — `egress` is the
 *               adapter's own declaration for src/channels/<kind>.js, null
 *               for every other file; `api` = the RAW-API rows the file
 *               DECLARES (B-2198, lane channel-api-declared): each row's hosts
 *               (+ its `refresh` endpoint) are hosts the file NAMES — the
 *               orchestrator's ONE fetch site reaches them with this file's
 *               credential — and its `docs` URLs are documentation the agent
 *               reads, never a request (those exact literals are blanked)
 * @param allow  { 'rel|host': reason }
 * @returns { rows, offenders, deadAllow, undeclared, deadDeclared }
 */
function census(files, allow) {
  const rows = [];
  const offenders = [];      // (file, host) constructed with no decision
  const undeclared = [];     // an adapter literal outside its EGRESS
  const deadDeclared = [];   // an EGRESS entry no literal in the file matches
  const used = new Set();
  for (const f of files) {
    let code = blankComments(f.text);
    for (const row of f.api || []) for (const u of row.docs || []) code = code.split(u).join('');
    const primitive = PRIMITIVE.test(code);
    const hosts = hostsOf(code);
    for (const row of f.api || []) for (const h of [...(row.hosts || []), ...(row.refresh ? [new URL(row.refresh).host] : [])]) hosts.add(String(h).toLowerCase());
    const isAdapter = Array.isArray(f.egress);
    rows.push({ rel: f.rel, primitive, hosts: [...hosts].sort(), adapter: isAdapter });
    if (isAdapter) {
      const declared = new Set(f.egress.map((h) => String(h).toLowerCase()));
      for (const h of hosts) if (!declared.has(h)) undeclared.push({ rel: f.rel, host: h });
      for (const h of declared) if (!hosts.has(h)) deadDeclared.push({ rel: f.rel, host: h });
      continue;
    }
    if (!primitive) continue;   // a literal in a file that makes no request is not egress
    for (const h of hosts) {
      const k = `${f.rel}|${h}`;
      if (allow[k]) used.add(k); else offenders.push({ rel: f.rel, host: h });
    }
  }
  const deadAllow = Object.keys(allow).filter((k) => !used.has(k));
  return { rows, offenders, undeclared, deadDeclared, deadAllow };
}

// ── THE ALLOWLIST: (file, host) → the reason this request is a decision ──
// Seeded at birth with the two files §3.1 names (gmail-sync, mounts) and with
// every other construction the tree held when the census was born, each with
// its reason. A NEW pair fails the suite until it is added HERE with one.
const RAW_API_MOUNT = 'B-2198 (D3): a host of the storage mounts\' DECLARED raw-API row (MountManager.OAUTH_API) — the raw API\'s orchestrator (src/server/channel-api.js, ONE fetch site, behind the grant) reaches it with a mount\'s lent token';
const ALLOW = {
  // ── the two seeds §3.1 names ──
  'src/gmail-sync.js|oauth2.googleapis.com': 'Gmail-as-a-folder mount (2.134.0): the OAuth code exchange + refresh for the read-only mail sync, under the user\'s own consent — the ORIGINAL of oauth-loopback\'s ephemeral mode',
  'src/gmail-sync.js|accounts.google.com': 'the consent page the loopback flow opens for the Gmail mount',
  'src/gmail-sync.js|www.googleapis.com': 'the `gmail.readonly` SCOPE identifier — a host literal in a file that makes requests, not a request target',
  'src/gmail-sync.js|gmail.googleapis.com': 'the Gmail API (history.list / messages.get) the read-only sync polls under the user\'s consent, 404-tolerant, cursor advanced only after a complete pass',
  'src/mounts.js|downloads.rclone.org': 'the one-click rclone install (pinned version into data/bin) — a human\'s click, boot self-heal of a missing binary',
  'src/mounts.js|graph.microsoft.com': 'the native OneDrive mount\'s Microsoft Graph base (global cloud), under the user\'s consent',
  'src/mounts.js|graph.microsoft.us': 'the native OneDrive mount\'s Microsoft Graph base (US Government cloud)',
  'src/mounts.js|graph.microsoft.de': 'the native OneDrive mount\'s Microsoft Graph base (Germany cloud)',
  'src/mounts.js|oauth2.googleapis.com': 'B-2198 (D3): the token endpoint (`refresh`) of the mounts\' declared raw-API row — the raw API\'s orchestrator refreshes a lent mount token there, in memory, single-flight',
  'src/mounts.js|www.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|gmail.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|docs.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|sheets.googleapis.com': RAW_API_MOUNT,
  'src/mounts.js|slides.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|drive.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|people.googleapis.com': RAW_API_MOUNT, 'src/mounts.js|tasks.googleapis.com': RAW_API_MOUNT,
  'src/mounts.js|microsoftgraph.chinacloudapi.cn': 'the native OneDrive mount\'s Microsoft Graph base (China cloud)',
  // ── every other construction the tree held when the census was born ──
  'src/server/cli-env.js|api.anthropic.com': '§ban-safety: the guarded models fetch — its GATES are pinned by scripts/test-vendor-whitelist.mjs; this row only records that the host is a known decision',
  'src/usage-routes.js|api.anthropic.com': '§ban-safety: the opt-in / human-gated usage reads — GATES pinned by scripts/test-vendor-whitelist.mjs',
  'src/server/text-model-client.js|openrouter.ai': 'lane rule-learning (q-037 P0): THE chat completions call that drafts the owner\'s 「我关心什么」 block — a button the owner pressed, zero-data-retention routing only; its GATES are pinned by scripts/test-vendor-whitelist.mjs',
  'src/plugins/tailscale.js|pkgs.tailscale.com': 'the tailscale plugin\'s install download (release index + binary) — a human\'s Install click',
  'src/plugins/frp.js|github.com': 'the frp plugin\'s pinned release tarball download — a human\'s Install click',
  'src/server/plugin-install.js|api.github.com': 'a plugin from a GitHub release: the release lookup of a human\'s Install or Update (consent per package), and once a day the public list of releases of each plugin installed that way (row B-44c1; the setting plugins.lookForUpdates)',
  'src/server/ops-routes.js|raw.githubusercontent.com': 'the update check (the public repo\'s package.json + CHANGELOG) behind ⚙ → Update VibeSpace — a human\'s click',
  'src/channels/fake.js|img.example.invalid': 'lane channel-rich: a REMOTE picture inside the fake world\'s mail HTML (a string the fake serves as a mail body, never a request this file makes) — the heavy leg proves the browser does not ask for it before Show pictures; `.invalid` never resolves',
  'src/node-runtime.js|nodejs.org': 'THE ONE downloader of a node release (lane runtime-floor): the instance\'s own runtime below the floor (scripts/update.sh / the boot pull — scripts/runtime-check.mjs) + the hub\'s device mirror route for a paired device that cannot reach nodejs.org itself — every archive sha256-checked against the mirror\'s SHASUMS256.txt before it is unpacked',
  'src/server/dropline-client.js|api.dropline.fish.audio': 'Dropline voice input (q-029 P0): THE vendor module — /v1/dictate only when the person clicks the microphone and stops (the voice-input plugin ON + the dropline key), /v1/me only on the card\'s Test; audio + key never logged',
  'src/server/dropline-client.js|api.fish.audio': 'Dropline voice input P1 (lane voice-p1-oauth-teach): the OAuth tier — /oauth/register ONCE per deployment on the owner\'s first Connect press, /oauth/token for the code the person\'s own consent landed and for the single-flight refresh of that grant; nothing else',
  'src/server/dropline-client.js|fish.audio': 'Dropline voice input P1: the consent page /oauth/authorize — the hub only BUILDS the address; the owner\'s browser opens it in a new tab after their Connect press (no hub request)',
  'data/bin/vibespace-exit|ifconfig.me': 'a help-text EXAMPLE the agent runs by hand through a borrowed exit (`curl https://ifconfig.me`); the tool\'s own fetch targets the VibeSpace API only',
};

// ── 1. the tree ───────────────────────────────────────────────────────────
console.log('§1 the egress census over the server-side tree');
let files = null, skipWhy = null;
try {
  const env = gitEnvFrom(process.env);
  const out = execFileSync('git', ['-C', REPO, 'ls-files', '-z', '--', 'src', 'server.js', 'data/bin'], { env, encoding: 'utf-8', maxBuffer: 16 << 20 });
  files = out.split('\0').filter(Boolean);
} catch (e) { skipWhy = `git ls-files failed: ${(e && e.stderr && String(e.stderr).trim()) || (e && e.message) || e}`; }
if (!files) {
  console.log(`  … SKIP: ${skipWhy} — the census reads the SOURCE list and this tree has none to read (export/tarball, or git not on PATH)`);
} else {
  const wanted = files.filter((rel) => !rel.startsWith('src/lib/')                  // browser code never holds a token
    && !/^data\/bin\/vibespace-agentd(-attach)?\.js$/.test(rel)                      // built bundles — their source is src/agentd
    && (/\.(js|mjs)$/.test(rel) || (/^data\/bin\/[^/.]+$/.test(rel))));              // JS, or an extensionless data/bin tool
  const input = [];
  for (const rel of wanted) {
    let text; try { text = fs.readFileSync(path.join(REPO, rel), 'utf-8'); } catch { continue; }   // tracked but deleted
    let egress = null, api = null;
    if (rel === 'src/mounts.js') api = Object.values(require(path.join(REPO, rel)).MountManager.OAUTH_API);   // the storage mounts' declared rows
    // An adapter's LIVE lane (src/channels/live/<kind>.js, P1b) constructs its own
    // requests (the Gmail Pub/Sub pull) and declares its own EGRESS the same way;
    // the lane CORE (lane.js) constructs none and declares none.
    if (/^src\/channels\/(live\/)?[^/]+\.js$/.test(rel) && !/\/(index|fake|lane)\.js$/.test(rel)) {
      const mod = require(path.join(REPO, rel));
      egress = Array.isArray(mod.EGRESS) ? mod.EGRESS : [];
      api = mod.adapter && mod.adapter.api ? [mod.adapter.api] : null;   // the raw-API row it declares (derived, never a hand list)
      // A lane whose transport is a vendor SDK (live/lark.js) constructs no
      // request itself: an EMPTY declaration is honest there, and the census
      // still holds it to it (a literal that appears later is undeclared).
      const constructs = PRIMITIVE.test(blankComments(text));
      ok(gateOf(Array.isArray(mod.EGRESS)) && (mod.EGRESS.length > 0 || !constructs), `${rel} declares ${constructs ? 'a non-empty' : 'its'} EGRESS (${constructs ? 'an adapter that constructs requests names its hosts' : 'it constructs no request of its own, so an empty declaration is the truth'})`);
    }
    input.push({ rel, text, egress, api });
  }
  const r = census(input, ALLOW);
  const egressFiles = r.rows.filter((x) => x.primitive || x.adapter);
  console.log(`  … ${input.length} files walked; ${egressFiles.length} construct requests:`);
  for (const x of egressFiles) console.log(`     ${x.adapter ? '[adapter] ' : ''}${x.rel}: ${x.hosts.length ? x.hosts.join(', ') : '(no vendor host literal)'}`);
  ok(gateOf(input.some((f) => f.rel === 'src/channels/lark.js')) && gateOf(input.some((f) => f.rel === 'src/channels/gmail.js')) && gateOf(input.some((f) => f.rel === 'src/channels/live/gmail.js' && Array.isArray(f.egress))) && gateOf(input.some((f) => f.rel === 'src/gmail-sync.js')) && gateOf(input.some((f) => f.rel === 'src/mounts.js')) && verdictOf(input.some((f) => f.rel === 'server.js')),
    'SCOPE: the walk really covers the two adapters, the Gmail push lane (judged as an adapter), the two seeded files and server.js (a census that can pass vacuously is not a census)');
  // ── r8958's follow (主开发 r8961): THE VENDOR STUB ANSWERS EVERY DECLARED HOST — a suite that says ZERO vendor calls preloads
  // scripts/fixtures/channels-vendor-stub.cjs, which REFUSES (never sends) a host outside its list; so every host a channel adapter
  // declares as its EGRESS is in that list (the host or a parent of it), read from the stub's own line: a host declared tomorrow is
  // red here until the stub answers it
  const stubText = fs.readFileSync(path.join(REPO, 'scripts/fixtures/channels-vendor-stub.cjs'), 'utf-8');
  const stubLine = /^const HOSTS = Object\.freeze\((\[[^\n]*\])\);$/m.exec(stubText);
  let stubHosts = [];
  try { stubHosts = stubLine ? JSON.parse(stubLine[1].replace(/'/g, '"')) : []; } catch { stubHosts = []; }
  const stubAnswers = (h, list) => list.some((d) => h === d || h.endsWith(`.${d}`));
  const unansweredOf = (files, list) => files.filter((f) => Array.isArray(f.egress)).flatMap((f) => f.egress.map((h) => String(h).toLowerCase()).filter((h) => !stubAnswers(h, list)).map((h) => `${f.rel} → ${h}`));
  const declaring = input.filter((f) => /^src\/channels\//.test(f.rel) && Array.isArray(f.egress) && f.egress.length);
  const unanswered = unansweredOf(declaring, stubHosts);
  ok(stubHosts.length > 0 && stubHosts.includes('slack.com') && declaring.length >= 4 && unanswered.length === 0,
    `the vendor stub answers every host the channel adapters declare (${declaring.length} adapters, ${stubHosts.length} stub hosts, ${unanswered.length} unanswered)`, unanswered.join('\n    '));
  const plantedUnanswered = unansweredOf([{ rel: 'src/channels/planted.js', egress: ['api.planted.test', 'slack.com'] }], stubHosts);
  ok(plantedUnanswered.length === 1 && plantedUnanswered[0] === 'src/channels/planted.js → api.planted.test',
    'RED CONTROL: an adapter that declares a host the stub does not answer is red, named by its file and host (src/channels/planted.js → api.planted.test)', plantedUnanswered);
  ok(r.undeclared.length === 0, `every host a channel adapter constructs a request to is in its own EGRESS (${r.undeclared.length} undeclared)`, r.undeclared.map((x) => `${x.rel} → ${x.host}`).join('\n    '));
  ok(r.deadDeclared.length === 0, `every EGRESS entry is a host the adapter really names (${r.deadDeclared.length} dead declarations)`, r.deadDeclared.map((x) => `${x.rel} declares ${x.host} but never names it`).join('\n    '));
  ok(r.offenders.length === 0, `every other outbound request targets an allowlisted (file, host) WITH a reason (${r.offenders.length} undecided)`,
    r.offenders.map((x) => `${x.rel} → ${x.host}   ⇒ add ALLOW['${x.rel}|${x.host}'] = '<why this request is a decision>'`).join('\n    '));
  ok(r.deadAllow.length === 0, `no dead allowlist entry (${r.deadAllow.length}) — a file that stopped constructing its allowlisted request must lose its row`, r.deadAllow.join('\n    '));
  // The two seeds §3.1 names are still the reason the allowlist is not a ban.
  ok(gateOf(Object.keys(ALLOW).some((k) => k.startsWith('src/gmail-sync.js|'))) && verdictOf(Object.keys(ALLOW).some((k) => k.startsWith('src/mounts.js|'))),
    'the allowlist was seeded at birth with src/gmail-sync.js and src/mounts.js (§3.1: an absolute ban would have been red on its first commit)');
  // A channel adapter's hosts and gmail-sync's overlap ON PURPOSE (the same
  // Google endpoints, two consumers); the census must see both, not collapse them.
  const gm = r.rows.find((x) => x.rel === 'src/channels/gmail.js'), gs = r.rows.find((x) => x.rel === 'src/gmail-sync.js');
  ok(gateOf(gm) && gateOf(gs) && verdictOf(gm.hosts.some((h) => gs.hosts.includes(h))), 'the Gmail adapter and gmail-sync name the same vendor hosts and each is judged by its own rule (adapter: EGRESS; gmail-sync: the allowlist)');
}

// ── 2. CONTROLS over synthetic files — the rule's own edges ──────────────
console.log('§2 controls: the rule over synthetic files');
{
  const mk = (rel, text, egress = null) => ({ rel, text, egress });
  // B-2198 (lane channel-api-declared): a declared raw-API row's hosts are NAMED hosts (EGRESS / ALLOW), its docs are not
  const ROW = { hosts: ['api.vendor.test'], docs: ['https://docs.vendor.test/ref'] };
  const ra = census([{ ...mk('src/channels/acme.js', "const doc = 'https://docs.vendor.test/ref';\nawait fetch(x);\n", []), api: [ROW] }], {});
  ok(ra.undeclared.length === 1 && ra.undeclared[0].host === 'api.vendor.test', 'POSITIVE: a host of the adapter\'s declared raw-API row missing from its EGRESS is undeclared (the row is egress)', ra.undeclared);
  const rb = census([{ ...mk('src/channels/acme.js', "const doc = 'https://docs.vendor.test/ref';\nawait fetch(x);\n", ['api.vendor.test']), api: [ROW] }], {});
  ok(rb.undeclared.length === 0 && rb.deadDeclared.length === 0, 'NEGATIVE: the row\'s hosts in EGRESS + its docs URL (documentation the agent reads) is clean');
  const rc = census([{ ...mk('src/channels/acme.js', "const doc = 'https://docs.vendor.test/ref';\nawait fetch('https://docs.vendor.test/other');\n", ['api.vendor.test']), api: [ROW] }], {});
  ok(rc.undeclared.length === 1 && rc.undeclared[0].host === 'docs.vendor.test', 'POSITIVE: only the EXACT declared docs literal is documentation — another literal of that host is still egress', rc.undeclared);
  const rd = census([{ ...mk('src/x.js', 'await fetch(u);\n'), api: [{ ...ROW, refresh: 'https://token.vendor.test/t' }] }], {});
  ok(rd.offenders.map((o) => o.host).sort().join(',') === 'api.vendor.test,token.vendor.test', 'POSITIVE: a non-adapter file\'s declared row (hosts + refresh) needs an allowlisted decision per host', rd.offenders);
  const r1 = census([mk('src/x.js', "const u = 'https://vendor.test/api';\nawait fetch(u);\n")], {});
  ok(r1.offenders.length === 1 && r1.offenders[0].host === 'vendor.test', 'POSITIVE: a host literal in a file with a request primitive is an undecided egress');
  const r2 = census([mk('src/x.js', "const u = 'https://vendor.test/api';\nawait fetch(u);\n")], { 'src/x.js|vendor.test': 'reason' });
  ok(r2.offenders.length === 0 && r2.deadAllow.length === 0, 'an allowlisted (file, host) with a reason is a decision');
  const r3 = census([mk('src/x.js', "const u = 'https://vendor.test/api';\n")], {});
  ok(r3.offenders.length === 0 && r3.rows[0].primitive === false, 'NEGATIVE: a host literal in a file that makes NO request is not egress');
  const r4 = census([mk('src/x.js', "// see https://vendor.test/docs\nawait fetch(url);\n")], {});
  ok(r4.offenders.length === 0, 'NEGATIVE: a host behind a whole-line // comment is prose (a census reads CODE)');
  const r5 = census([mk('src/x.js', "await fetch('http://127.0.0.1:3456/x');\nawait fetch('https://api.example.com/y');\n")], {});
  ok(r5.offenders.length === 0, 'NEGATIVE: loopback and RFC 2606 example hosts are never egress');
  const r6 = census([mk('src/x.js', "await fetch('https://vendor.test/api');\n")], { 'src/x.js|vendor.test': 'r', 'src/gone.js|old.vendor.test': 'moved away' });
  ok(r6.deadAllow.length === 1 && r6.deadAllow[0] === 'src/gone.js|old.vendor.test', 'a dead allowlist entry is reported (moved/renamed ⇒ update the allowlist)');
  const r7 = census([mk('src/channels/v.js', "const A = 'https://a.vendor.test/x';\nawait fetch(A);\n", ['b.vendor.test'])], {});
  ok(r7.undeclared.length === 1 && r7.undeclared[0].host === 'a.vendor.test' && r7.deadDeclared.length === 1 && r7.deadDeclared[0].host === 'b.vendor.test' && r7.offenders.length === 0,
    'an ADAPTER is judged by its own EGRESS in both directions — an undeclared literal AND a declaration nothing uses — never by the allowlist');
  const r8 = census([mk('src/channels/v.js', "const A = 'https://a.vendor.test/x';\n", ['a.vendor.test'])], {});
  ok(r8.undeclared.length === 0 && r8.deadDeclared.length === 0, "an adapter's literals are checked whether or not the file holds a primitive today (the declaration must be trustworthy before the first fetch lands)");
  const r9 = census([mk('src/x.js', "const u = `https://${host}/api`;\nawait fetch(u);\n")], {});
  ok(r9.offenders.length === 0, 'BOUNDARY, stated: a host held in a VARIABLE is invisible to a literal census — the adapter contract (fence 3, in-process fetch) and review carry that case');
  ok(gateOf(PRIMITIVE.test("https.request({")) && gateOf(PRIMITIVE.test("await fetch(")) && gateOf(PRIMITIVE.test("import got from 'got'; got(")) && !PRIMITIVE.test("fetchJson(") && !PRIMITIVE.test("prefetch("),
    'the primitive detector matches the request shapes and not fetchJson/prefetch');
}

// ── lane webhook-l1-server: THE OWNER-CONFIGURED HOST — a webhook caller's reply URL is no vendor's host (no EGRESS row
// can name it), so it is judged by the address it RESOLVES to: src/egress-fence.js is the one client (resolve once, every
// answer through addressVerdict, the socket pinned to the judged address, no redirect followed) and the webhook adapter
// constructs no request of its own ──
{
  const ef = fs.readFileSync(path.join(REPO, 'src/egress-fence.js'), 'utf-8');
  const wh = fs.readFileSync(path.join(REPO, 'src/channels/webhook.js'), 'utf-8');
  const at = (t, n) => t.indexOf(n);
  const fetchBody = ef.slice(at(ef, 'async function fenceFetch('));
  ok(at(fetchBody, 'resolveOnce(') > 0 && at(fetchBody, 'mod.request(') > at(fetchBody, 'resolveOnce(') && gateOf(/lookup: pinned/.test(fetchBody)) && (fetchBody.match(/mod\.request\(/g) || []).length === 1, 'owner-configured host: the fence resolves ONCE, then makes its ONE request with the lookup pinned to the judged address');
  ok(gateOf(/const why = addressVerdict\(a\.address\); if \(why\) return \{ ok: false, code: 'private-address'/.test(ef)) && verdictOf(/for \(const a of all\)/.test(ef)), 'owner-configured host: EVERY resolved answer is judged by addressVerdict (private refused unless the switch says so)');
  ok(!/statusCode >= 300[^\n]*location/i.test(fetchBody) && verdictOf(/code: 'redirect'/.test(fetchBody)), 'owner-configured host: a 3xx is an answer — never followed');
  ok(!PRIMITIVE.test(wh.replace(/fetchFence\(/g, 'X(')) && gateOf(/fetchFence\(c\.delivery\.replyUrl, /.test(wh)) && verdictOf(/EGRESS = Object\.freeze\(\[\]\)/.test(wh)), 'the webhook adapter constructs no request: its one send goes through the fence (EGRESS = [] — no vendor host)');
}

// ── the exit check (lane cli-update-needs-nothing; the owner 2026-11-17 «A就行»): THE OWNER-CONFIGURED CHECK ADDRESS — no vendor's host
// (the address is the owner's setting `browser.exitCheckUrl`, never a literal), asked ONLY at a person's press, THROUGH the profile's
// own proxy: src/server/browser-exit-check.js is the one client (its first hop the keeper's forwarder on loopback — the name resolved by
// the profile's proxy, never here — so the fence's address pinning cannot apply; its URL rules do, on the setting, and its answer rules
// here: no redirect followed, a deadline, a byte cap). Gates: a person's press only; the address from the owner's setting; through the
// profile's forwarder; never a timer ──
{
  const ec = fs.readFileSync(path.join(REPO, 'src/server/browser-exit-check.js'), 'utf-8');
  const ks = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf-8');
  const rb = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf-8');
  const ex = fs.readFileSync(path.join(REPO, 'src/browser-exit.js'), 'utf-8');
  ok((ec.match(/https?\.request\(/g) || []).length === 1 && gateOf(/sock = net\.connect\(\{ host: fw\.hostname, port: Number\(fw\.port\) \}\);/.test(ec)) && (ec.match(/net\.connect\(/g) || []).length === 1 && gateOf(/CONNECT \$\{target\} HTTP\/1\.1/.test(ec)) && hostsOf(blankComments(ec)).size === 0,
    'the exit check: ONE request, its only socket to the profile\'s forwarder (CONNECT host:port — the name the proxy\'s to resolve), no host literal in the file');
  ok(gateOf(/if \(status >= 300 && status < 400\) \{ finish\(\{ ok: true, status, contentType, body: Buffer\.alloc\(0\) \}\); return; \}/.test(ec)) && gateOf(/n > capBytes/.test(ec)) && gateOf(/deadlineMs = X\.DEADLINE_MS/.test(ec)) && verdictOf(/servername: net\.isIP\(host\) \? undefined : host/.test(ec)),
    'the exit check: a redirect is an answer (never followed), the body capped, a deadline, TLS verified as the check host itself');
  ok((ks.match(/EXC\.requestThrough\(/g) || []).length === 1 && gateOf(/const url = EXIT\.checkUrlVerdict\(readSetting\(EXIT\.EXIT_URL_KEY\)\.v\);/.test(ks)) && gateOf(/const readSetting = \(k\) => \{[\s\S]{0,200}v = serverSetting\(k\)/.test(ks)) && gateOf(/router\.post\('\/api\/browser\/profiles\/:id\/exit-check'[\s\S]{0,200}refuseAgentBearer\(req, res, EXIT_IS_USERS\)/.test(rb)) && verdictOf(/const DEADLINE_MS = 8000;/.test(ex)),
    'the exit check\'s gates: its one caller the keeper\'s exitCheck, the address read from the owner\'s setting (judged by checkUrlVerdict), the route a person\'s (an agent\'s token refused) — never a timer');

  // ── THIS SERVER'S OWN EXIT (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630): WHAT VIBESPACE ASKS BY ITSELF. Two services built in, by name; the same one request; ONE switch (browser.serverExitAuto). Its two hosts stand in a file
  // that makes no request, so the walk above sees no egress in them: they are listed here, each a decision ──
  const SERVICES = { 'get.geojs.io': 'the first service: the time zone and the country of the place this server goes out from, for browsers without a proxy (it learns this server\'s public address and the hour)', 'ipwho.is': 'the one beside it, by the person\'s choice in the settings' };
  const se = fs.readFileSync(path.join(REPO, 'src/server/server-exit.js'), 'utf-8'), named = [...hostsOf(blankComments(ex))].sort();
  ok(verdictOf(JSON.stringify(named) === JSON.stringify(Object.keys(SERVICES).sort())) && gateOf(Object.values(SERVICES).every((w) => w.length > 40)) && hostsOf(blankComments(se)).size === 0,
    `this server's own exit: the hosts its rules name are exactly these ${named.length} (${named.join(', ')}), and the file that asks names none`, named);
  const asks = [...ks.matchAll(/serverExit\.byItself\(\)/g)].length, behind = /if \(serverExitBySelf === true\) onLease\(\(ev\) => \{ if \(!ev \|\| ev\.kind !== 'browser-ready' \|\| !ev\.local \|\| ev\.adopted\) return;[^\n]*leavesHere\(p\)[^\n]*serverExit\.byItself\(\); \}\);/.test(ks);
  ok((se.match(/EXC\.requestThrough\(/g) || []).length === 1 && !PRIMITIVE.test(blankComments(se)) && !/setInterval|setTimeout/.test(blankComments(se)) && asks === 1 && verdictOf(behind) && !/server-exit'[^\n]*byItself/.test(rb),
    'this server\'s own exit: the same ONE request and no other, no timer, begun by itself at ONE place (behind the start of a browser that leaves by this server), and no route makes it ask by itself', { asks, behind });
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
