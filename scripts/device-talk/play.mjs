// THE DEVICE LINK'S TALK, READ ALOUD. talk.json holds what the hub says, line by line; this file says it to a running device agent over its
// connections (the unix socket · `--stdio`, the stream that ssh carries · a WebSocket which the agent dials) and writes down what it hears.
// It knows the frames and nothing of the agent's inside, and loads no file of src/: an agent written anew in another language is asked by the
// same words. It starts nothing and ends nothing: scripts/test-device-talk.mjs hands it the agent's two starts. NOT a test-*.mjs on purpose.
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DATA = 0, CREDIT = 2, PING = 3, PONG = 4, NONE = Buffer.alloc(0);

/** One link: a frame is [u32 length][u8 kind][u32 channel][bytes]; channel 0 carries one JSON a line, every other channel bytes under credit. */
class Wire {
  constructor(stream, window, patience = Infinity) {
    Object.assign(this, { stream, window, patience, unheard: 0, rest: NONE, half: NONE, lines: [], bytes: new Map(), room: new Map(), kept: new Map(), waiting: [], ended: false });
    stream.on('data', (d) => this.feed(d));
    for (const e of ['close', 'error']) stream.on(e, () => { this.ended = true; this.wake(); });
  }
  frame(kind, chan, body = NONE) { const h = Buffer.alloc(9); h.writeUInt32BE(5 + body.length, 0); h[4] = kind; h.writeUInt32BE(chan, 5); this.stream.write(Buffer.concat([h, body])); }
  say(line) { this.frame(DATA, 0, Buffer.from(JSON.stringify(line) + '\n')); }
  /** bytes on a channel, never more than the other side has given room for (a window to begin with, then what it credits) → whether all of them went */
  async give(chan, body) {
    for (let at = 0; at < body.length;) {
      const room = await this.until(() => ((this.room.get(chan) ?? this.window) > 0 ? this.room.get(chan) ?? this.window : undefined), 8000); if (!room) return false;
      const part = body.subarray(at, at + Math.min(room, 65536)); this.room.set(chan, room - part.length); at += part.length; this.frame(DATA, chan, part);
    }
    return true;
  }
  credit(chan, n) { const c = Buffer.alloc(4); c.writeUInt32BE(n, 0); this.frame(CREDIT, chan, c); }
  /** from now on nothing is credited on this channel; `open` gives all of it back and goes on as before */
  hold(chan) { this.kept.set(chan, 0); }
  open(chan) { const n = this.kept.get(chan); this.kept.delete(chan); if (n) this.credit(chan, n); }
  wake() { for (const f of this.waiting.splice(0)) f(); }
  feed(d) {
    this.rest = Buffer.concat([this.rest, d]);
    while (this.rest.length >= 4) {
      const n = this.rest.readUInt32BE(0); if (this.rest.length < 4 + n) break;
      const kind = this.rest[4], chan = this.rest.readUInt32BE(5), body = Buffer.from(this.rest.subarray(9, 4 + n)); this.rest = this.rest.subarray(4 + n);
      if (kind === DATA) this.unheard = 0;
      if (kind === PING) this.frame(PONG, chan);
      else if (kind === DATA && chan === 0) { this.half = Buffer.concat([this.half, body]); for (let i; (i = this.half.indexOf(10)) >= 0; this.half = this.half.subarray(i + 1)) this.lines.push(JSON.parse(this.half.subarray(0, i).toString())); }
      else if (kind === DATA) { this.bytes.set(chan, Buffer.concat([this.bytes.get(chan) || NONE, body])); if (this.kept.has(chan)) this.kept.set(chan, this.kept.get(chan) + body.length); else this.credit(chan, body.length); }
      else if (kind === CREDIT && body.length === 4) this.room.set(chan, (this.room.get(chan) ?? this.window) + body.readUInt32BE(0));
    }
    this.wake();
  }
  /** what `look` answers as soon as it answers something, or undefined at the bound or the link's end. A link on which two long waits in a row ran
   *  out and nothing at all came is mute: the lines that are left are waited for a tenth of a second each, so the reading ends and says where it was. */
  async until(look, ms) {
    const long = ms >= 4000; ms = Math.min(ms, this.unheard >= 2 ? 100 : this.patience);
    for (const end = Date.now() + ms; ;) {
      const r = look(); if (r !== undefined) return r;
      const left = end - Date.now(); if (left <= 0 && long) this.unheard++; if (left <= 0 || this.ended) return undefined;
      await new Promise((go) => { const t = setTimeout(go, left); this.waiting.push(() => { clearTimeout(t); go(); }); });
    }
  }
}

/** The connection to an agent's unix socket, once it listens (its own witness file, or the natural path). */
export async function openSocket(root) {
  const at = () => { try { return fs.readFileSync(path.join(root, 'state', 'socket-path'), 'utf8').trim(); } catch { return path.join(root, 'state', 'agentd.sock'); } };
  for (const end = Date.now() + 15000; ;) {
    const s = net.connect(at()); const up = await new Promise((r) => { s.once('connect', () => r(true)); s.once('error', () => r(false)); });
    if (up) return s;
    if (Date.now() > end) throw new Error('the agent opened no socket'); await sleep(50);
  }
}
/** The stream of a bridge's stdin and stdout; of one accepted WebSocket. */
export const ofChild = (c) => ({ write: (b) => c.stdin.write(b), on: (e, f) => (e === 'data' ? c.stdout.on('data', f) : c.on(e, f)), end: () => c.stdin.end() });
export const ofWebSocket = (ws) => ({ write: (b) => ws.send(b), on: (e, f) => ws.on(e === 'data' ? 'message' : e, (m) => f(e === 'data' ? Buffer.from(m) : m)), end: () => ws.close() });

/** Several readers meet at a line before any of them goes on. */
export function meeting(n) { let here = 0, open; let gate = new Promise((r) => { open = r; }); return async () => { const g = gate; if (++here === n) { here = 0; const o = open; gate = new Promise((r) => { open = r; }); o(); } await g; }; }

/** a long text whose every part is unlike every other: numbered lines, cut to the length asked */
const longText = (n) => { let s = ''; for (let i = 1; s.length < n; i++) s += `${String(i).padStart(7, '0')}\n`; return Buffer.from(s.slice(0, n)); };

const filled = (v, words) => (typeof v === 'string' ? Object.entries(words).reduce((s, [k, x]) => s.split(`<${k}>`).join(String(x)), v) : Array.isArray(v) ? v.map((x) => filled(x, words))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, filled(x, words)])) : v);

/** Read `lines` over one connection → one record a line: what was said, what was heard. What may differ from one reading to the next is written in
 *  the talk (`vary`: told by its kind alone · `mayBeMissing`: left out) and never judged here. */
export async function read({ way, stream, dir, home, token, talk, lines = talk.lines, meet = async () => { }, words = {}, patience }) {
  const files = path.join(dir, `files-${way}`); fs.mkdirSync(files, { recursive: true });
  const w = new Wire(stream, talk.window, patience), heardAll = [], known = { D: files, HOME: home, WAY: way, ...words }; let id = 100, chan = 10, saidPid = null, came = 0; const taken = new Set();
  const back = [[files, '<D>'], [home, '<HOME>'], [`-${way}`, '-<WAY>']];
  const ports = () => Object.entries(known).filter(([k, v]) => typeof v === 'number' && !/16$|^AGENT$|^CLAUDE$|^SAID$/.test(k)).map(([k, v]) => [`:${v}`, `:<${k}>`]);
  const plain = (s) => [...back, ...ports()].reduce((x, [a, b]) => x.split(a).join(b), s);
  const told = (v, vary, key = '') => {
    if (vary.includes(key) && v !== undefined && v !== null) return `<${Array.isArray(v) ? 'list' : typeof v}>`;
    if (talk.now.fields.includes(key) && v !== undefined && v !== null) return typeof v === 'number' && Math.abs(Date.now() - v) <= talk.now.within ? '<now, in ms>' : `<not now in ms: ${typeof v}>`;
    if (talk.counts.includes(key) && typeof v === 'number') return v === came ? '<all that came>' : `<${v}, and ${came} came>`;
    if (talk.programs.includes(key) && v !== undefined && v !== null) return v === known.AGENT ? '<the agent>' : v === known.CLAUDE ? '<the claude>' : v === saidPid ? '<the program that said so>' : `<the number of none of them: ${typeof v}>`;
    if (typeof v === 'string') return plain(v);
    if (Array.isArray(v)) { const a = v.map((x) => told(x, vary)); return talk.anyOrder.includes(key) ? a.sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1)) : a; }
    if (!v || typeof v !== 'object') return v;
    const more = v.isDir === true ? [...vary, ...talk.varyInAFolder] : vary;
    return Object.fromEntries(Object.keys(v).sort().filter((k) => k !== 'id' && k !== 'chan' && !talk.mayBeMissing.includes(k)).map((k) => [k, told(v[k], more, k)]));
  };
  const isPort = (n) => Number.isInteger(n) && n > 0 && n < 65536;   // a door that the agent never told of is not knocked at
  for (const t of lines) {
    if (t.meet) await meet();
    if (t.elsewhere) {
      if (!isPort(known[t.elsewhere])) { heardAll.push({ name: t.name, heard: [{ elsewhere: 'NO DOOR WAS TOLD' }] }); continue; }
      const others = ['127.0.0.2', ...Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address)];
      const open = await Promise.all(others.map((host) => new Promise((r) => { const s = net.connect({ port: Number(known[t.elsewhere]), host }); const end = (x) => { clearTimeout(late); s.destroy(); r(x); }, late = setTimeout(() => end(false), 1500); s.once('connect', () => end(true)); s.once('error', () => end(false)); })));
      if (open.some(Boolean)) await sleep(150);   // what such a knock set off is over before the next line is said
      heardAll.push({ name: t.name, heard: [{ elsewhere: open.some(Boolean) ? 'OPEN' : 'shut' }] }); continue;
    }
    if (t.hello) {
      w.say({ op: 'hello', protoVersion: 1, hostToken: token, serverVersion: '0.0.0', nonceH: crypto.randomBytes(32).toString('base64'), ...t.hello });
      const a = await w.until(() => w.lines.find((x) => ['hello-ack', 'auth-fail', 'proto-mismatch'].includes(x.op)), 10000); taken.add(a);
      if (a && a.op === 'hello-ack') w.say({ op: 'ok' });
      heardAll.push({ name: t.name, heard: a ? [told(Object.fromEntries(['op', ...talk.greeting].filter((k) => a[k] !== undefined).map((k) => [k, a[k]])), talk.vary)] : [], ...(a && Array.isArray(a.capabilities) ? { can: [...a.capabilities].sort() } : {}) });
      continue;
    }
    const c = t.same ? chan : t.chan ? ++chan : 0, mine = ++id, at = w.lines.length, had = () => (w.bytes.get(c) || NONE), before = had().length;
    const line = t.say && { ...filled(t.say, known), id: mine }; if (line && t.chan) line.chan = c;
    if (t.settles) for (const end = Date.now() + 3000; Date.now() < end; await sleep(20)) { const n = ++id, from = w.lines.length; w.say({ ...line, id: n }); const a = await w.until(() => w.lines.slice(from).find((x) => x.id === n), 8000); taken.add(a); if (!JSON.stringify(a || '').includes(filled(t.settles, known))) break; }
    if (t.file) fs.writeFileSync(filled(t.file, known), 'made up\n');
    let door = null, doorSaid = ''; if (t.knock && isPort(known[t.knock])) { door = net.connect(Number(known[t.knock]), '127.0.0.1', () => door.write(t.bytes)); door.on('error', () => { }); door.on('data', (d) => { doorSaid += d; w.wake(); }); }
    const asBytes = (x) => (x === undefined ? NONE : /^long:\d+$/.test(x) ? longText(Number(x.slice(5))) : /^hex:/.test(x) ? Buffer.from(filled(x, known).slice(4), 'hex') : Buffer.from(filled(x, known)));
    let went = true; if (t.room) w.hold(c);
    if (t.bytesFirst) went = await w.give(t.onChan || c, asBytes(t.bytesFirst));
    if (line) w.say(line);
    if (t.bytes && !t.knock) went = await w.give(t.onChan || c, asBytes(t.bytes));
    let room = null; if (t.room) { await w.until(() => (had().length - before >= talk.window ? true : undefined), 4000); await sleep(250); room = had().length - before > talk.window ? 'MORE THAN THERE WAS ROOM FOR' : 'no more than there was room for'; w.open(c); }
    const answers = () => w.lines.slice(at).filter((x) => x.id === mine || (t.chan && line && x.chan === c) || (t.same && x.chan === c) || (t.answer && x.op === t.answer));
    const enough = () => { const a = answers(); const b = had().subarray(before); return a.length >= (t.ends ?? (line || t.answer ? 1 : 0)) && (!t.says || b.includes(asBytes(t.says))) && (!t.want || b.length >= t.want) ? a : undefined; };
    let heard = await w.until(enough, t.silent ? 250 : 8000) || answers(); for (const x of heard) taken.add(x);
    if (door) { const push = heard[0]; if (push) { const got = await w.until(() => (w.bytes.get(push.chan) || NONE).toString().includes(t.bytes) || undefined, 4000); w.frame(DATA, push.chan, Buffer.from('come in')); const back2 = await w.until(() => doorSaid.includes('come in') || undefined, 4000); heard = [...heard, { came: got === true, went: back2 === true }]; } door.destroy();
      if (push) { const gone = await w.until(() => w.lines.slice(at).find((x) => x.op === 'tcp-close' && x.chan === push.chan), 4000); if (gone) { taken.add(gone); heard = [...heard, gone]; } } }
    for (const [k, f] of Object.entries(t.keep || {})) { const v = heard.find((x) => x[f] !== undefined)?.[f]; known[k] = v; if (f === 'port') known[`${k}16`] = Number(v || 0).toString(16).padStart(4, '0'); }
    const vary = [...talk.vary, ...(t.vary || [])], counted = heard.flatMap((x) => talk.counts.map((k) => x[k])).filter((n) => typeof n === 'number');
    for (const n of counted) await w.until(() => (had().length >= n ? true : undefined), 4000);   // a count rides the control channel and may overtake the bytes it counts
    const bytes = had().subarray(before); came = had().length; saidPid = Number((/pid:(\d+)/.exec(had().toString()) || [])[1]) || null; if (saidPid) known.SAID = saidPid;
    heardAll.push({ name: t.name, heard: t.holds ? [{ op: heard[0]?.op, holds: JSON.stringify(heard).includes(filled(t.holds, known)) }] : (t.once ? heard.slice(0, 1) : heard).map((x) => told(x, vary)),
      ...(went ? {} : { went }), ...(room ? { room } : {}), ...(t.sum ? { sum: `${bytes.length} bytes, sha256 ${crypto.createHash('sha256').update(bytes).digest('hex')}` } : {}),
      ...(t.sum ? {} : t.says && !t.text ? { came: bytes.includes(asBytes(t.says)) } : t.chan && bytes.length ? { bytes: t.raw ? bytes.toString('hex') : plain(bytes.toString()).replace(/pid:\d+/g, 'pid:<n>')[t.text ? 'trimEnd' : 'toString']() } : {}) });
  }
  await sleep(150); const over = w.lines.filter((x) => !taken.has(x) && !talk.atAnyTime.includes(x.op));   // what was said and belongs to no line: an answer said twice, a word nobody asked for
  heardAll.push({ name: 'nothing was said that no line had asked for', heard: over.map((x) => told(x, talk.vary)) });
  stream.end?.(); return heardAll;
}
