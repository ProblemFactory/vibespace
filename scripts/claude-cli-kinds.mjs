#!/usr/bin/env node
// THE RECORD KINDS OF ONE RECORDED RUN, BY NAME ALONE (row B-6455, lane bl-ci). A claude build since 2.1.354 ships in compiled form: its
// file holds no source text, so scripts/claude-cli-dump.mjs has nothing to read and no record table can be taken from it. What such a
// build writes is learned from a RUN of it — made-up conversations against a stand-in service. This script READS what such a run left
// and prints scripts/fixtures/claude-cli/<version>-kinds-run.json: each kind of record with how often it came, the names of its fields
// (in every record of the kind, or in some), the names inside the objects src/record-shape.js judges, and the types of the content blocks.
//   IT STARTS NOTHING, opens no socket and writes no file. NAMES ONLY: a kind, a field, a block's type and, on the error stream, a new
//   word of a list the table declares as closed; no other value of any record is printed, and a key or a word that is not spelled like a
//   name is never shown. It refuses the person's own store (~/.claude, or where CLAUDE_CONFIG_DIR says), a folder that holds it and a
//   link into it, and follows no link inside a folder: a recorded run is a made-up one, in a folder of its own.
//   A SCENE THAT WAS NOT PLAYED IS NOT KNOWN: --not-played says which, by the codes of NOT_PLAYED; the build's row in ⚙ Diagnostics says
//   them (src/record-shape.js RUN_CLI_VERSIONS). A kind missing here is never «gone».
// Usage: node scripts/claude-cli-kinds.mjs --played "<scene>; <scene>" --not-played limit,paired --stdout <file.jsonl> --transcript <file or folder>
//   what this release does not know of the run goes to the error stream: a line for each kind on no list of ours, a line a shape for fields.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), R = require('../src/record-shape.js');

const NAME = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** the kind a record is of: system/<subtype>, result/<subtype>, attachment/<its type>, control_request/<its subtype>, else its type */
export function kindOf(r) {
  if (!isObject(r) || typeof r.type !== 'string') return null;
  const sub = r.type === 'system' || r.type === 'result' ? r.subtype : r.type === 'attachment' ? r.attachment?.type : r.type === 'control_request' ? r.request?.subtype : null;
  const kind = typeof sub === 'string' ? `${r.type}/${sub}` : r.type;
  return kind.split('/').every((x) => NAME.test(x)) ? kind : null;
}
/** the names of the objects' own keys → { times, always, sometimes, unnamed? } (unnamed: how many keys were no field's name) */
function namesOf(objects) {
  const n = new Map(); let unnamed = 0;
  for (const o of objects) for (const k of Object.keys(o)) if (NAME.test(k)) n.set(k, (n.get(k) || 0) + 1); else unnamed++;
  const names = [...n.keys()].sort(), all = names.filter((k) => n.get(k) === objects.length);
  return { times: objects.length, always: all, sometimes: names.filter((k) => !all.includes(k)), ...(unnamed ? { unnamed } : {}) };
}
/** PURE: the records of one carrier → { <kind>: { times, always, sometimes, inside?, blocks? } }, kinds in the order first met */
export function kindsOf(records, carrier) {
  const by = new Map();
  for (const r of records) { const k = kindOf(r); if (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(r); } }
  const out = {};
  for (const [kind, list] of by) {
    const row = namesOf(list), inside = {};
    const walk = (objects, spec, at) => { for (const [k, sub] of Object.entries(spec ? spec.nested : {})) { const vs = objects.map((o) => o[k]).filter(isObject); if (vs.length) { inside[at + k] = namesOf(vs); walk(vs, sub, at + k + '.'); } } };
    walk(list, R.SHAPES[R.shapeKeyOf('claude', carrier, list[0])], '');
    if (list[0].type === 'attachment') { const vs = list.map((o) => o.attachment).filter(isObject); if (vs.length) inside.attachment = namesOf(vs); }
    if (Object.keys(inside).length) row.inside = inside;
    if (list[0].type === 'user' || list[0].type === 'assistant') row.blocks = [...new Set(list.flatMap((o) => (Array.isArray(o.message?.content) ? o.message.content.map((b) => b?.type) : [])).filter((t) => typeof t === 'string' && NAME.test(t)))].sort();
    out[kind] = row;
  }
  return out;
}
/** PURE: the one build the records name (its own word: init's claude_code_version, a transcript row's version) → [versions] */
export const buildsIn = (records) => [...new Set(records.flatMap((r) => [r?.claude_code_version, isObject(r) && 'sessionId' in r ? r.version : null]).filter((v) => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)))];
/** a key, a block's type or an enum's word as it may be said: a name, or that it is none (never the value itself) */
const BLOCK = 'message.content[].type=';
const said = (x) => { const s = String(x), at = s.startsWith(BLOCK) ? BLOCK : ''; return at + (s.slice(at.length).split('.').every((p) => NAME.test(p)) ? s.slice(at.length) : '(no name)'); };
/** PURE: what the release's own judge says of the raw records, a line a shape — names, and a declared enum's new word */
export function unknownTo(records, carrier) {
  const by = new Map();
  for (const r of records) { const d = R.unknownFields('claude', carrier, r); if (!d) continue; const s = by.get(d.shape) || new Set(); d.fields.forEach((f) => s.add(said(f))); d.enumDrift.forEach((e) => s.add(`${e.field}=${said(e.value)}`)); by.set(d.shape, s); }
  return [...by].map(([shape, s]) => `${shape} · ${[...s].join(' ')}`);
}
/** the kinds the normalizer itself keeps an unknown-record notice for (its own lists judge, never a copy of them) */
export function unlistedIn(records) {
  const { MessageManager } = require('../src/message-manager.js'), m = new MessageManager('a recorded run');
  for (const r of records) m.processLive(structuredClone(r));
  return m.addedKinds().filter((k) => k.kind === 'record').map((k) => 'the kind ' + k.name.split('/').map(said).join('/'));
}
/** the records of a JSONL file, and how many of its lines are none */
function read(file) {
  const records = []; let torn = 0;
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (!l.trim()) continue; let r = null; try { r = JSON.parse(l); } catch { } if (isObject(r)) records.push(r); else torn++; }
  return { records, torn };
}
/** the .jsonl files at a path, in order; a link inside a folder is not followed, and counted */
function filesOf(p, links) {
  if (!fs.statSync(p).isDirectory()) return [p];
  return fs.readdirSync(p, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => {
    if (e.isSymbolicLink()) { links.n++; return []; }
    const at = path.join(p, e.name);
    return e.isDirectory() ? filesOf(at, links) : e.isFile() && e.name.endsWith('.jsonl') ? [at] : [];
  });
}
/** a person's own store is no recorded run: asked of the real path — in the store, or a folder that holds it */
function ownStore(p, stores) {
  const real = (x) => { try { return fs.realpathSync(x); } catch { return path.resolve(x); } }, at = real(p) + path.sep;
  return stores.filter(Boolean).map((s) => real(s) + path.sep).some((s) => at.startsWith(s) || s.startsWith(at));
}

/** the whole answer of the command: { json, said, notes } or { error } — `notes`: what of the run was not read */
export function recording({ stdout = [], transcript = [], played = [], notPlayed = [], home = os.homedir(), config = process.env.CLAUDE_CONFIG_DIR }) {
  if (!stdout.length || !transcript.length) return { error: 'both roads are asked: --stdout <file.jsonl> and --transcript <file or folder>' };
  if (!played.length) return { error: 'which scenes were played? --played "<scene>; <scene>"' };
  const odd = notPlayed.filter((c) => !R.NOT_PLAYED.includes(c));
  if (odd.length) return { error: `not a scene's code: ${odd.join(', ')} (${R.NOT_PLAYED.join(', ')})` };
  for (const p of [...stdout, ...transcript]) if (ownStore(p, [path.join(home, '.claude'), config])) return { error: 'the person\'s own ~/.claude, a file in it or a folder that holds it: a recorded run is a made-up one, in a folder of its own' };
  const links = { n: 0 }, readAll = (list) => list.flatMap((p) => filesOf(p, links)).map(read), roads = { stdout: readAll(stdout), transcript: readAll(transcript) };
  const all = Object.fromEntries(Object.entries(roads).map(([k, files]) => [k, files.flatMap((f) => f.records)]));
  const builds = buildsIn([...all.stdout, ...all.transcript]);
  if (builds.length !== 1) return { error: `the records name ${builds.length ? 'more than one build: ' + builds.join(', ') : 'no build'}` };
  const json = { _note: 'RECORDED from made-up conversations against a stand-in service, by scripts/claude-cli-kinds.mjs — names only, never edited by hand.', cli: builds[0], played, notPlayed, stdout: kindsOf(all.stdout, 'stream'), transcript: kindsOf(all.transcript, 'transcript') };
  const torn = Object.entries(roads).map(([k, files]) => [k, files.reduce((s, f) => s + f.torn, 0)]).filter(([, n]) => n).map(([k, n]) => `${k}: ${n} line(s) that are no record`);
  return { json, notes: [...torn, ...(links.n ? [`${links.n} link(s) in the folders, not followed`] : [])], said: [...unlistedIn(all.stdout), ...unlistedIn(all.transcript), ...unknownTo(all.stdout, 'stream'), ...unknownTo(all.transcript, 'transcript')] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const a = process.argv.slice(2), opts = (k) => a.flatMap((x, i) => (x === k && a[i + 1] ? [a[i + 1]] : []));
  let r;
  try { r = recording({ stdout: opts('--stdout'), transcript: opts('--transcript'), played: opts('--played').flatMap((s) => s.split(';')).map((s) => s.trim()).filter(Boolean), notPlayed: opts('--not-played').flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean) }); } catch (e) { r = { error: `not read: ${(e && e.code) || 'an error'}` }; }
  if (r.error) { console.error(r.error); process.exit(2); }
  for (const l of r.notes) console.error('not read: ' + l);
  for (const l of r.said) console.error('this release does not know: ' + l);
  process.stdout.write(JSON.stringify(r.json, null, 1) + '\n');
}
