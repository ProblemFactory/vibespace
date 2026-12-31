/**
 * THE LONG-LIVED SETUP-TOKEN EXPIRY SWEEP (B-211a) — the claude descriptor's `expirySweep` hook
 * (src/harnesses/claude.js). MOVED VERBATIM out of server.js (lane dc-seams-server, decoupling wave
 * 2b, review rv-server-core M9): server.js now asks every descriptor's expirySweep({accounts,
 * serverNotice}) on its boot timer + 6 h interval and names no harness.
 */
// Long-lived-token expiry sweep (B-211a): setup-token tokens live exactly 1
// year and a 401 has NO self-heal — warn while there's still time to re-mint.
// Once per boot, notice-deduped per account.
const { oatExpiredBy } = require('../login-expiry.js'); // B-8703 follow: ONE last day, the page's and the server's
function checkOatExpiry({ accounts, serverNotice }) {
  try {
    for (const a of accounts.list().accounts) {
      if (!a.oat || typeof a.oatDaysLeft !== 'number') continue;
      if (oatExpiredBy(a)) {   // B-8703 follow: the last day (0 days left) still serves — not expired
        serverNotice(`oat-expired-${a.id}`, `The long-lived token for "${a.name}" has EXPIRED — sessions using it will fail until you re-mint one (Manage agents: «Use on every machine (long-lived token, expired)…» on its row).`, { level: 2 });
      } else if (a.oatDaysLeft <= 21) {
        serverNotice(`oat-expiring-${a.id}`, `The long-lived token for "${a.name}" expires ${a.oatDaysLeft < 1 ? 'within a day' : `in ${a.oatDaysLeft} days`} — re-mint it soon (Manage agents: «Use on every machine (long-lived token)…» on its row).`, { level: 2, journal: `${a.oatDaysLeft} days left` });   // B-ae8c step two (C2)
      }
    }
  } catch { }
}

module.exports = { checkOatExpiry };
