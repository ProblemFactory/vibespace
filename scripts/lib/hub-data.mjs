// hub-data.mjs — A MADE-UP HUB'S BUFFERS FOLDER HAS A DATA FOLDER OF ITS OWN (row B-fc0d). The create names its hub's data folder by
// going one step up from the buffers folder it is handed (src/ws-create.js, `path.dirname(BUFFERS_DIR)`), and what hangs on that folder
// lists and clears `<data>/browser-env` and `<data>/browser-profiles` twenty seconds after a start. A suite whose buffers folder lay
// straight under the temp folder made the machine's shared temp folder its hub's data: every such suite read, and cleared, what all the
// others had left there, on its own loop. The inner folder is «buffers», never the hub's own «session-buffers»: under that name the
// person's sent texts are kept beside it (src/server/user-input.js), which no suite here asks for. NOT a test-*.mjs on purpose.
// The census: scripts/test-fixture-isolation.mjs ⑦.
import { scratchDir } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';

/** `<a scratch folder of this name>/buffers`, made: the folder above it is that made-up hub's data, and nobody else's */
export function buffersOf(name) { const dir = path.join(scratchDir(name), 'buffers'); fs.mkdirSync(dir, { recursive: true }); return dir; }
