'use strict';
/**
 * GET /api/draft-picture/:run/:id — a picture that came back into the box of the run `run` with a message a Stop took out of the queue (row B-1e68; src/server/draft-pictures.js keeps it).
 *   · THE OWNER'S SIGNED-IN PAGE ONLY: auth.js has no door for this path (its class is «page»: the sign-in cookie, 401 without), so neither a shared page nor a paired frontend, whose own
 *     doors are all named, gets here; a request that carries a bearer is refused by name;
 *   · nothing of the request becomes a path: the row is looked for in the hub's own list, under that very run, and the file is named by the row's hash;
 *   · the type from the row's closed table, nosniff; never cached: the picture ends with the draft;
 *   · no such row ⇒ 404 `unknown`; its file is gone ⇒ 410 `gone`, and the hub takes the row out and says so to the conversation's pages.
 */
const { endsWithReply } = require('../server/file-reply.js');

const RUN_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/, ID_RE = /^[0-9a-f]{18}$/;

function registerDraftPictureRoutes(app, { pictures }) {
  app.get('/api/draft-picture/:run/:id', async (req, res) => {
    if (req.headers.authorization) return res.status(403).json({ error: 'a picture of the input box is shown to the owner\'s signed-in page only — a bearer token is refused here', code: 'bearer_refused' });
    const run = String(req.params.run || ''), id = String(req.params.id || '');
    if (!RUN_RE.test(run) || !ID_RE.test(id)) return res.status(400).json({ error: 'not a picture\'s place', code: 'bad_place' });
    let got = null;
    try { got = await pictures.open(run, id); } catch { return res.status(500).json({ error: 'the picture could not be read', code: 'unreadable' }); }
    if (!got) return res.status(404).json({ error: 'no such picture here', code: 'unknown' });
    if (got.gone) return res.status(410).json({ error: 'the picture is not here any more', code: 'gone' });
    res.setHeader('Content-Type', got.row.mediaType);
    res.setHeader('Content-Length', String(got.row.bytes));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    const rs = got.fh.createReadStream();
    rs.on('error', () => res.destroy());
    endsWithReply(rs, res);
    rs.pipe(res);
  });
}

module.exports = { registerDraftPictureRoutes };
