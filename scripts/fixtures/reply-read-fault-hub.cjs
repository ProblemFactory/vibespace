// B-a1c5 L7 (主开发 r11053 / r11070): A STAND-IN HUB for scripts/test-reply-read-faults.mjs — ONE of the hub's routes mounted on a
// real express app from the file the parent names (the product's own module, or a red copy whose site carries the release's line),
// beside GET /alive. Like the hub (server.js: its uncaughtException handler exits), an error nobody hears ends this process.
// argv: <kind: plugin | pages | node> <module path, or the route's text file for «node»> <root folder> <the repository>
// It prints «PORT <n>» once it listens. The parent ends it by its handle.
'use strict';
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const [kind, mod, root, repo] = process.argv.slice(2);
const express = require(path.join(repo, 'node_modules/express'));
const app = express();
app.use(express.json({ limit: '4mb' }));
app.get('/alive', (req, res) => res.send('alive'));
if (kind === 'plugin') {
  require(mod).create({ rootDir: root, app, hostVersion: '2.369.24', log: { log() { }, warn() { } }, broadcast() { }, agentEnv: () => ({ PATH: process.env.PATH }) });
} else if (kind === 'pages') {
  const pages = require(mod).create({ dataDir: path.join(root, 'data'), requestAuthed: () => true, publicUrl: () => null });
  pages.registerRoutes(app);
  app.post('/test/publish', async (req, res) => res.json(await pages.publishContent({ html: Buffer.from(String(req.body.b64 || ''), 'base64'), name: 'picture', srcKey: 'test:picture', makePublic: true, mediaType: 'image/png' })));
} else if (kind === 'node') {
  // the route's own text, as src/server/mounts-plugins-wiring.js holds it, run with the names it reads (app, rootDir, fs, path, require,
  // fileReader — the train's one reader, src/server/file-reply.js)
  new Function('app', 'rootDir', 'fs', 'path', 'require', 'fileReader', fs.readFileSync(mod, 'utf8'))(app, root, fs, path, createRequire(path.join(repo, 'src/server/mounts-plugins-wiring.js')), require(path.join(repo, 'src/server/file-reply.js')).fileReader);
} else throw new Error(`no such kind: ${kind}`);
const srv = app.listen(0, '127.0.0.1', () => process.stdout.write(`PORT ${srv.address().port}\n`));
