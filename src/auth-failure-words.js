'use strict';
// THE CLI's AUTH-FAILURE WORDS (lane bl-accounts, 主开发 r10752 / r10755) — PURE, imports nothing. The one classifier the device's
// Claude quota hook (src/harnesses/claude-quota.js; the rate limit capture reaches it through that hook) needs from the hub's pool
// decisions, MOVED here from src/account-pool-auto.js with its two patterns, its lines as they stood (scripts/test-architecture.mjs
// §107 checks them byte for byte against the 2.369.439 release's), so the device bundle no longer carries the pool file (109 KB of
// esbuild's output) for one function. The pool file requires it back and exports the SAME function object: every hub caller unchanged.

// ── auth-failure classification (2.335.0, owner report: a banned/expired/
// out-of-credit account never triggered a pool switch — the engine only spoke
// QUOTA). Pure: given the CLI's own error surface (api_retry status/message or
// an error result text), is this an AUTH-CLASS failure the pool should route
// around? 401 is also what a mid-refresh race looks like, so a lone first-
// attempt 401 does NOT qualify — the CLI retries, and attempt ≥2 means the
// refresh already had its chance. Explicit ban/credit/disabled messages
// qualify immediately regardless of status.
const AUTH_FAIL_RE = /oauth.*(revoked|invalid|expired)|token.*(revoked|expired)|authentication[_ ]error|credit balance|organization.*(disabled|suspended)|account.*(disabled|suspended|banned)|invalid.*api.?key|forbidden/i;
// A message-ONLY qualification (no status code) additionally needs API-layer
// context in the text — error-result records carry a whole turn's failure
// text, and an agent's own tooling could legitimately print "authentication
// error" about some third-party system. Real CLI API failures embed
// "API Error: 4xx" / "Anthropic" / "OAuth" alongside the reason.
const API_CTX_RE = /\bapi\b|anthropic|oauth|\b40[13]\b|claude\.ai/i;
function classifyAuthFailure({ status, message, attempt } = {}) {
  const msg = String(message || '');
  if (AUTH_FAIL_RE.test(msg) && (status != null || API_CTX_RE.test(msg))) return true;
  const st = Number(status);
  if (st === 403) return true; // never a refresh race — an authenticated, refused identity
  if (st === 401) return (attempt || 0) >= 2;
  return false;
}

module.exports = { classifyAuthFailure };
