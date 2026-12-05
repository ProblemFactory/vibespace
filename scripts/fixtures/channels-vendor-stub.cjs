// A VENDOR STUB for chrome legs that drive a REAL channel account through its
// consent (docs/design-integrations-per-account.zh.md chunk 3; the lane's rule:
// "ZERO vendor calls: OAuth consent runs against a stub loopback, never a real
// provider"). Preloaded into a SCRATCH worktree server with
//   NODE_OPTIONS=--require <this file>   VS_VENDOR_STUB_DIR=<scratch dir>
// it replaces globalThis.fetch BEFORE server.js runs, so the Gmail adapter
// (which binds globalThis.fetch at create time) talks to these canned answers
// for the Google hosts. A host it does not answer NEVER LEAVES the machine (主开发 r8961): the loopback (and a URL that is
// no http(s) address) passes through; every other host is REFUSED as with no network (a failed fetch), recorded with
// `refused: true` and its caller. Its list is every host the tree's channel adapters declare as their EGRESS (a host
// and its subdomains), held to them by test-channels-egress. The consent
// itself is the product's own loopback (oauth-loopback.js): the suite lands the
// browser's redirect on it (or pastes it back), and the token EXCHANGE the
// loopback then makes is answered here.
//
// <dir>/mode.json (re-read on every call) steers it: {email, refresh:
// 'ok'|'invalid_grant', expiresIn}; <dir>/calls.ndjson records every
// intercepted call as {at, method, host, path, by} — never a body, never a token;
// `by` = the product's own frames (src/…:line, the nearest first) that asked the fetch, so a red names its caller (主开发 r8958).
// Never loaded by product code. Slack (design 012): slack.com + files.slack.com through scripts/fixtures/slack-vendor.cjs.
'use strict';
const fs = require('fs');
const path = require('path');
const DIR = process.env.VS_VENDOR_STUB_DIR || null;
// the hosts this stub answers: every channel adapter's declared EGRESS (one line: test-channels-egress reads it)
const HOSTS = Object.freeze(['oauth2.googleapis.com', 'accounts.google.com', 'gmail.googleapis.com', 'www.googleapis.com', 'mail.google.com', 'docs.googleapis.com', 'sheets.googleapis.com', 'slides.googleapis.com', 'drive.googleapis.com', 'people.googleapis.com', 'tasks.googleapis.com', 'pubsub.googleapis.com', 'open.feishu.cn', 'accounts.feishu.cn', 'open.larksuite.com', 'accounts.larksuite.com', 'feishucdn.com', 'larksuitecdn.com', 'slack.com', 'files.slack.com', 'avatars.slack-edge.com', 'api.slack.com', 'problemfactory.github.io']);
// a declared host covers its subdomains (Lark's pictures come from s1-imfile.feishucdn.com …)
const within = (h, list) => list.some((d) => h === d || h.endsWith(`.${d}`));
// the people's picture hosts get a plain canned answer: a 1×1 PNG
const PICTURE_HOSTS = Object.freeze(['avatars.slack-edge.com', 'feishucdn.com', 'larksuitecdn.com']);
const PICTURE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// the loopback: the scratch hub's own addresses (its routes, the suite's own servers) — the one passage to the real network
const LOOPBACK = (h) => h === 'localhost' || h.endsWith('.localhost') || /^127\./.test(h) || h === '[::1]' || h === '::1' || h === '0.0.0.0';
// design 012 (Slack S1): slack.com / files.slack.com are answered by the SAME recorded fake the fast suites use
// (scripts/fixtures/slack-vendor.cjs), its messages moved to an hour ago (the store keeps recent messages only)
// lane slack-search: mode.json `slackScopes` (the scopes header Slack answers — e.g. with search:read) and `slack429`
// ({method: retryAfterSec}) steer the same fake, re-read on every call
const slackMode = { tsShift: Math.floor(Date.now() / 1000) - 1700000100 - 3600 };
const slackFake = require('./slack-vendor.cjs').createSlackVendor({ mode: slackMode });
const real = globalThis.fetch;
let n = 0;
const mode = () => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'mode.json'), 'utf-8')); } catch { return {}; } };
const J = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
// lane lark-signin-dialog: mode.json `gmailHold: true` HOLDS the pass's mailbox reads (history / threads — never the consent's
// own profile read) until the suite clears it (re-read every 100 ms, at most 60 s): a pass slower than the landing it follows
const holdGmail = async () => { for (let i = 0; i < 600 && mode().gmailHold; i++) await new Promise((r) => setTimeout(r, 100)); };
const THREADS = [
  { id: 't-quote', subject: 'Supplier quote v3', from: 'Brook <brook@example.test>', text: 'The revised quote is attached.' },
  { id: 't-interview', subject: 'Interview on Thursday', from: 'Cass <cass@example.test>', text: 'Does 15:00 work for you?' },
  { id: 't-news', subject: 'Weekly digest', from: 'Ada <ada@example.test>', text: 'Nothing urgent this week.' },
];
const b64u = (s) => Buffer.from(s, 'utf-8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const message = (t, full) => ({ id: `${t.id}-m1`, threadId: t.id, internalDate: String(Date.now() - 120000), snippet: t.text,
  payload: { mimeType: full ? 'text/plain' : 'multipart/alternative', headers: [{ name: 'Subject', value: t.subject }, { name: 'From', value: t.from }, { name: 'Date', value: new Date().toUTCString() }], body: full ? { data: b64u(t.text) } : {} } });

// the caller, named: the frames under the tree's src/ in the asking stack (node_modules aside), at most four, the nearest first
const byOf = (stack) => String(stack || '').split('\n').slice(1).filter((l) => !/node_modules/.test(l)).map((l) => /\bat (?:async )?(?:([^\s(]+) )?\(?.*?[\\/](src[\\/][^\s:)]+:\d+)/.exec(l)).filter(Boolean).slice(0, 4).map((m) => (m[1] ? `${m[1]} ${m[2]}` : m[2]));
globalThis.fetch = async function stubFetch(url, init = {}) {
  let u;
  try { u = new URL(String(url && url.url ? url.url : url)); } catch { return real(url, init); }
  if (!/^https?:$/.test(u.protocol) || LOOPBACK(u.hostname)) return real(url, init);
  if (!within(u.hostname, HOSTS)) {
    // NEVER SENT (主开发 r8961): refused as with no network, recorded with the mark and its caller — a suite that says ZERO
    // vendor calls reads no such record
    if (DIR) { try { fs.appendFileSync(path.join(DIR, 'calls.ndjson'), JSON.stringify({ at: Date.now(), method: (init && init.method) || 'GET', host: u.hostname, path: u.pathname, by: byOf(new Error().stack), refused: true }) + '\n'); } catch {} }
    throw Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(`getaddrinfo ENOTFOUND ${u.hostname} (refused by the vendor stub: a host it does not answer is never sent)`), { code: 'ENOTFOUND', hostname: u.hostname }) });
  }
  const m = mode();
  if (DIR) { try { fs.appendFileSync(path.join(DIR, 'calls.ndjson'), JSON.stringify({ at: Date.now(), method: (init && init.method) || 'GET', host: u.hostname, path: u.pathname, by: byOf(new Error().stack) }) + '\n'); } catch {} }
  if (within(u.hostname, PICTURE_HOSTS)) return new Response(PICTURE, { status: 200, headers: { 'Content-Type': 'image/png' } });
  if (u.hostname === 'slack.com' || u.hostname === 'files.slack.com') { slackMode.scopes = m.slackScopes || undefined; slackMode.status429 = m.slack429 || undefined; return slackFake.fetchFn(url, init); }
  if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/token') {
    const form = new URLSearchParams(String((init && init.body) || ''));
    n++;
    if (form.get('grant_type') === 'refresh_token') {
      if (m.refresh === 'invalid_grant') return J(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' });
      return J(200, { access_token: `stub-at-${n}`, expires_in: Number(m.expiresIn || 3600), token_type: 'Bearer' });
    }
    return J(200, { access_token: `stub-at-${n}`, refresh_token: `stub-rt-${n}`, expires_in: Number(m.expiresIn || 3600), scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send', token_type: 'Bearer' });
  }
  if (u.hostname === 'gmail.googleapis.com') {
    const p = u.pathname.replace(/^\/gmail\/v1\/users\/me/, '');
    if (m.api === '401') return J(401, { error: { code: 401, message: 'Request had invalid authentication credentials.', status: 'UNAUTHENTICATED' } });
    if (m.gmailHold && (p === '/history' || p === '/threads' || p.startsWith('/threads/'))) await holdGmail();
    if (p === '/profile') return J(200, { emailAddress: m.email || 'ada@example.test', historyId: '1000', messagesTotal: THREADS.length });
    if (p === '/history') return J(200, { historyId: '1000' });
    if (p === '/threads') return J(200, { threads: THREADS.map((t) => ({ id: t.id, snippet: t.text, historyId: '1000' })), resultSizeEstimate: THREADS.length });
    const tm = /^\/threads\/([^/]+)$/.exec(p);
    if (tm) {
      const t = THREADS.find((x) => x.id === decodeURIComponent(tm[1]));
      if (!t) return J(404, { error: { code: 404, message: 'Requested entity was not found.' } });
      return J(200, { id: t.id, historyId: '1000', messages: [message(t, u.searchParams.get('format') === 'full')] });
    }
  }
  return J(404, { error: { code: 404, message: `not stubbed: ${u.hostname}${u.pathname}` } });
};
