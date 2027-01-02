// record-gone-world.mjs — a hub's own folders, a home and a program's transcripts, all made up, over the two real threads of the records (src/server/conversation-record.js): what scripts/test-record-gone.mjs and scripts/test-record-kept.mjs stand on. `name`: that of the suite's scratch folder.
import { scratchDir, anchored } from '../scratch.mjs';
import './gone-when-killed.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './check.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { claudeTalk, CONV } from './claude-talk.mjs';

/** how many bytes one record of this file takes, by the product's own store: a scene about room counts in these, and not by a number that stood when a record was larger */
export async function recordBytes({ STORE, open, dir, file, conv }) {
  const st = STORE.create({ open, dir, most: 2 ** 40, down: 2 ** 40 }); await st.make({ program: 'claude', conv, who: conv, whose: { conv }, mark: 'm', where: { files: [file], conv } }); st.close(); let n = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (!e.name.startsWith('index.db')) n += fs.statSync(p).size; } }; walk(dir); return n;
}
export function world(name) {
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir(name); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
  const V = require(at('src/server/record-view.js')), REC = require(at('src/server/conversation-record.js')), LINES = require(at('src/server/own-lines-store.js')), N = require(at('src/normalizers.js')), T = require(at('src/transcript-service.js')), OWN = require(at('src/own-lines.js')), BELT = require(at('src/agent-output-belt.js')), STORE = require(at('src/record-store.js')), A = require(at('src/sessions-assemble.js')), MC = mutantCopies(name, REPO), store = require(at('src/harnesses')).get('claude').store;
  const ROOT = path.join(DIR, 'hub'), DATA = path.join(ROOT, 'data'), BUF = path.join(DATA, 'session-buffers'), CWD = '/w/p', HOT = ['sk-', 'ant-'].join('') + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4', lines = [], live = new Map(); fs.mkdirSync(BUF, { recursive: true });
  const begin = () => REC.begin({ rootDir: ROOT, dataDir: DATA, buffersDir: BUF, activeSessions: live, throwaway: true, log: (l) => lines.push(l) }), its = (conv, more = {}) => REC.ofEnded({ backend: 'claude', conv, cwd: CWD, name: 'A talk', ...more }), ID = (k) => CONV.replace(/0001$/, String(k).padStart(4, '0'));
  const write = (conv, recs, cwd = CWD) => { const f = store.placesOf(conv, cwd)[0]; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, recs.map((r) => J(r) + '\n').join('')); return f; }, other = write(ID(99), claudeTalk(1, 2), '/w/other'), PROJECTS = path.dirname(path.dirname(other));
  const svc = T.createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => ({ raw: () => [], rawAsync: async () => { } }) }), ref = (conv) => ({ backend: 'claude', sessionId: conv, cwd: CWD }), view = (conv, more = {}) => V.viewGone({ backend: 'claude', conv, cwd: CWD, name: 'A talk', sid: 'v-1', ...more }), all = (conv, v) => svc.page(ref(conv), { offset: 0, limit: 100000, rs: v.mark, sid: 'v-1' });
  /** the words of each card, as a person reads them */
  const words = (c) => [c.id, c.role, c.turnIndex, !!c.rewound, (Array.isArray(c.content) ? c.content : []).filter((b) => b && ['text', 'thinking'].includes(b.type)).map((b) => b.text || b.thinking || '').join('|')], listOf = (recs, conv) => { const mm = N.createMessageManager('claude', 'v-1', { threadId: conv }); mm.convertHistory(structuredClone(recs)); return mm; };
  const kept = async (conv) => (await LINES.copiesOf(DATA, 'claude', conv)).length, idsOf = async (conv) => { const v = await view(conv); return v && !v.late ? (await all(conv, v)).messages.map((c) => c.id) : v; }, mutant = (rel, from, to, tag) => MC.load(rel, anchored(fs.readFileSync(at(rel), 'utf8'), from, to, tag), tag);
  return { REPO, require, at, ok, report, J, DIR, V, REC, LINES, N, T, OWN, BELT, STORE, A, MC, store, ROOT, DATA, BUF, CWD, HOT, lines, live, begin, its, ID, write, other, PROJECTS, svc, ref, view, all, words, listOf, kept, idsOf, mutant };
}
