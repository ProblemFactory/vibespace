'use strict';
// B-a1c5 L7 (主开发 r11053 / r11070 / r11079): A FILE READ INTO A REPLY THAT FAILS. A read stream piped into a reply with no listener on
// its own errors ended the hub (an error nobody hears is server.js's uncaughtException exit). Its listener, ONE for every such site:
// before the reply's first byte, a refusal that carries NO HEADER OF THE BODY IT DID NOT SEND — its length, its type and its name are
// withdrawn before the status (a stated length with no body leaves a kept connection waiting, or reading the next reply as this body);
// after a byte, the reply is destroyed (never a clean end of a cut file).
const BODY_HEADERS = ['Content-Length', 'Content-Type', 'Content-Disposition'];
function readFault(res, status = 404) {
  return () => {
    if (res.headersSent) { try { res.destroy(); } catch { } return; }
    for (const h of BODY_HEADERS) res.removeHeader(h);
    res.status(status).end();
  };
}
module.exports = { readFault, BODY_HEADERS };
