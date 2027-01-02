// scripts/lib/kernel-room.mjs — WHAT THE KERNELS OF A CONNECTION TOOK, AND WHAT THIS SYSTEM ALLOWS THEM, as lines of a suite's own log. Nothing here is judged.
// WHY: a suite that stops reading, and looks at what then stands with its sender, stands on how much the two kernels between take first. That is the machine's own: on test machine 2, from one hour to the next
// (2027-01-01, 17:46Z), they took a whole answer of 24 MB where they had taken two or three, and three suites were red there by turns and nowhere else. One line while it is red, and the same one while it is green, say what moved.
// WHAT MOVED (the first reading there, 2027-01-02): the SEND buffer, 33.5 MB from a connection's first byte on, the most that system allows; elsewhere the most is 4.2, and a new one begins with 2.6. `freshRoads` asks the next question.
// READ FROM: the system's list of its connections (`ss`, which also knows how large each buffer is now; where there is no such program /proc/net/tcp, which knows only what waits), its limits (/proc/sys/net/ipv4), what
// all its connections hold together (/proc/net/sockstat), and the memory group this process is in. What is not told here is said to be so: on a machine where a file is missing that is an answer too.
import fs from 'node:fs';
import net from 'node:net';
import { spawnSync, execFile } from 'node:child_process';

const SS = ['/usr/bin/ss', '/bin/ss', '/usr/sbin/ss', '/sbin/ss'].find((p) => fs.existsSync(p)) || null, ASK = ['-Htinm'], HOW = { encoding: 'utf8', timeout: 4000, maxBuffer: 1 << 26 };
const read = (f) => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return null; } }, portOf = (a) => Number(a.slice(a.lastIndexOf(':') + 1));
const mb = (n) => (Number.isFinite(n) ? `${Math.round(n / 1e4) / 100} MB` : 'not told');

/** PURE: what `ss -tinm` says → [{ from, to, unread, unsent, snd, rcv, flight, mixed }]: an end's port and the other end's, what waits there to be read, what was sent there and is not taken yet, how large both buffers are now; how
 *  many segments it may have under way, and how far out of order it reckons that they come (the system says nothing of that while it is the three that every connection begins with) */
export function endsOf(text) {
  const out = [];
  for (const l of String(text || '').split('\n')) {
    const m = /^(\S+)\s+(\d+)\s+(\d+)\s+(\S+:\d+)\s+(\S+:\d+)/.exec(l), k = /skmem:\(r\d+,rb(\d+),t\d+,tb(\d+)/.exec(l), at = (w) => Number(new RegExp(`\\b${w}:(\\d+)`).exec(l)?.[1]) || null;
    if (m) out.push({ from: portOf(m[4]), to: portOf(m[5]), unread: Number(m[2]), unsent: Number(m[3]), snd: null, rcv: null, flight: null, mixed: null });
    if (k && out.length) Object.assign(out[out.length - 1], { rcv: Number(k[1]), snd: Number(k[2]), flight: at('cwnd'), mixed: at('cwnd') && (at('reordering') || 3) });
  }
  return out;
}
/** PURE: /proc/net/tcp → the same, the buffers' sizes not known */
export const endsOfProc = (text) => String(text || '').split('\n').map((l) => /^\s*\d+: [0-9A-F]+:([0-9A-F]{4}) [0-9A-F]+:([0-9A-F]{4}) [0-9A-F]{2} ([0-9A-F]{8}):([0-9A-F]{8})/.exec(l)).filter(Boolean)
  .map((m) => ({ from: parseInt(m[1], 16), to: parseInt(m[2], 16), unsent: parseInt(m[3], 16), unread: parseInt(m[4], 16), snd: null, rcv: null, flight: null, mixed: null }));
/** PURE: one way of one connection, from the port `a` to the port `b`, in what an `ends…` gave → { taken, unsent, unread, snd, rcv, flight, mixed } | null: no such connection is there now. `taken`: what the two kernels hold of it */
export function holds(ends, a, b) {
  const x = ends.find((e) => e.from === a && e.to === b), y = ends.find((e) => e.from === b && e.to === a); if (!x && !y) return null;
  const unsent = x ? x.unsent : 0, unread = y ? y.unread : 0; return { taken: unsent + unread, unsent, unread, snd: x ? x.snd : null, rcv: y ? y.rcv : null, flight: x ? x.flight : null, mixed: x ? x.mixed : null };
}
const fromProc = () => [...endsOfProc(read('/proc/net/tcp')), ...endsOfProc(read('/proc/net/tcp6'))];
/** the connections as they are now. `now`: this turn of the loop waits for it (a scene whose next step must not come later than it would); else beside the loop */
const endsNow = () => { const r = SS ? spawnSync(SS, ASK, HOW) : null; return r && r.status === 0 && r.stdout ? endsOf(r.stdout) : fromProc(); };
const endsBeside = () => (SS ? new Promise((done) => { execFile(SS, ASK, HOW, (e, out) => done(!e && out ? endsOf(out) : fromProc())); }) : Promise.resolve(fromProc()));

const wordsOf = (what, rows) => {
  const all = rows.filter(Boolean), sum = (k) => all.reduce((n, r) => n + (r[k] || 0), 0), most = (k) => { const l = all.map((r) => r[k]).filter(Number.isFinite); return l.length ? Math.max(...l) : NaN; };
  return `  · kernels, ${what}: ${all.length ? `they hold ${mb(sum('taken'))}${rows.length > 1 ? ` of ${all.length} connections` : ''} (${mb(sum('unsent'))} sent and not taken, ${mb(sum('unread'))} there to be read); ${rows.length > 1 ? 'the largest ' : ''}send buffer now ${mb(most('snd'))}, receive buffer ${mb(most('rcv'))}; the sender may have ${most('flight') || 'not told'} segments under way and reckons with ${most('mixed') || 'not told'} out of order` : 'no such connection is there any more'}`;
};
/** → the line for the log: what the kernels hold of these ways, [from, to] each, by the ports of the two ends */
export const kernelsNow = (what, ways) => { const ends = endsNow(); return wordsOf(what, ways.map(([a, b]) => holds(ends, a, b))); };
export const kernels = async (what, ways) => { const ends = await endsBeside(); return wordsOf(what, ways.map(([a, b]) => holds(ends, a, b))); };
/** the way from this socket's far end to it, and the way it sends */
export const toIt = (s) => [s.remotePort, s.localPort], fromIt = (s) => [s.localPort, s.remotePort];

/** TWO NEW CONNECTIONS THAT NOBODY READS, 48 MB given to each: one at 127.0.0.1, one at an address of this computer that nothing was ever sent from. → their two lines
 *  A Linux keeps in mind, for each pair of addresses, how far out of order the segments of earlier connections came, and a new one between the same two reckons with that from its first byte: its send buffer is made to match, up to the most that
 *  the system allows. Two addresses that never met begin with the three of every connection. Where the first line says tens of MB and the second says 2.6, that memory is what moved; where both say the same it is not */
export async function freshRoads() {
  if (process.platform !== 'linux') return [];
  const part = () => 2 + Math.floor(Math.random() * 250), lines = [];
  for (const [what, at] of [['a new connection at 127.0.0.1', '127.0.0.1'], ['a new one between two addresses that never met', `127.${part()}.${part()}.${part()}`]]) {
    const srv = net.createServer((s) => { s.on('error', () => { }); s.write(Buffer.alloc(48e6)); }); let c = null;
    try {
      await new Promise((r, j) => { srv.once('error', j); srv.listen(0, at, r); }); c = net.connect(srv.address().port, at); c.on('error', () => { }); c.pause(); await new Promise((r) => c.once('connect', r)); await new Promise((r) => setTimeout(r, 150));
      lines.push(await kernels(what, [toIt(c)]));
    } catch (e) { lines.push(`  · kernels, ${what}: not tried (${(e && e.code) || e})`); } finally { c?.destroy(); srv.close(); }
  }
  return lines;
}
/** PURE: the third number of a page table's line is the most, the second the one where it begins to spare */
const pages = (t) => (t ? t.split(/\s+/).map((n) => mb(Number(n) * 4096)).join(' / ') : 'not told'), bytes = (t) => (t ? t.split(/\s+/).map(Number).map(mb).join(' / ') : 'not told');
/** THE MOST THAT A SEND BUFFER MAY HOLD HERE, in bytes (the last of tcp_wmem's three; 0: not told). A suite that looks at what stands with a sender once the kernels are full sends so much more than it is to see: what it sees is then
 *  its own amount again, whichever machine it is */
export const sendMost = () => Number((read('/proc/sys/net/ipv4/tcp_wmem') || '').split(/\s+/)[2]) || 0;
/** → the line of the system: its limits, what is used of them now, how often it had to spare, and the same of the memory group this process is in */
export function systemRoom() {
  const own = /^0::(.*)$/m.exec(read('/proc/self/cgroup') || ''), dir = own ? [`/sys/fs/cgroup${own[1] === '/' ? '' : own[1]}`, '/sys/fs/cgroup'].find((d) => fs.existsSync(`${d}/memory.current`)) : null, at = (f) => (dir ? read(`${dir}/${f}`) : null);
  const tcp = /^TCP:.* mem (\d+)/m.exec(read('/proc/net/sockstat') || ''), net = (read('/proc/net/netstat') || '').split('\n').filter((l) => l.startsWith('TcpExt:')).map((l) => l.split(' ')), ext = (k) => { const i = net.length > 1 ? net[0].indexOf(k) : -1; return i > 0 ? net[1][i] : 'not told'; };
  const sock = /^sock (\d+)$/m.exec(at('memory.stat') || ''), some = /^some avg10=(\S+)/m.exec(at('memory.pressure') || ''), most = at('memory.max');
  return `  · the system: Linux ${read('/proc/sys/kernel/osrelease') || 'not told'}; a send buffer may be ${bytes(read('/proc/sys/net/ipv4/tcp_wmem'))}, a receive buffer ${bytes(read('/proc/sys/net/ipv4/tcp_rmem'))} (least / at first / most), grown by itself: ${read('/proc/sys/net/ipv4/tcp_moderate_rcvbuf') ?? 'not told'}; `
    + `all connections may hold ${pages(read('/proc/sys/net/ipv4/tcp_mem'))} and hold ${tcp ? mb(Number(tcp[1]) * 4096) : 'not told'}, spared ${ext('TCPMemoryPressures')} times, a full receive buffer thinned ${ext('PruneCalled')} times; `
    + `this process's memory group: ${mb(Number(at('memory.current') ?? NaN))} of ${most === 'max' ? 'no bound' : mb(Number(most ?? NaN))}, its connections ${sock ? mb(Number(sock[1])) : 'not told'}, short of memory ${some ? some[1] : 'not told'} % of the last ten seconds; asked by ${SS || '/proc/net/tcp (no ss here)'}`;
}
