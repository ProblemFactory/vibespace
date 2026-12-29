// What a set of processes LISTENS on, read from the kernel's own tables: the sockets each of them holds (/proc/<pid>/fd) looked up in
// /proc/net/tcp, tcp6 and unix. For a suite that says «this server has no port»: the count is of the processes, not of a port somebody
// remembered. Read only of processes the suite started itself. → { tcp: ['tcp 0100007F:14B5', …], unix: ['/path', '@abstract', …] }
import fs from 'node:fs';

export function listensOf(pids) {
  const held = new Set();
  for (const pid of pids) {
    let fds = [];
    try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch { continue; }
    for (const fd of fds) { try { const m = /^socket:\[(\d+)\]$/.exec(fs.readlinkSync(`/proc/${pid}/fd/${fd}`)); if (m) held.add(m[1]); } catch { /* closed meanwhile */ } }
  }
  const rows = (name) => { try { return fs.readFileSync(`/proc/net/${name}`, 'utf8').split('\n').slice(1).map((l) => l.trim().split(/\s+/)); } catch { return []; } };
  const tcp = ['tcp', 'tcp6'].flatMap((name) => rows(name).filter((f) => f[3] === '0A' && held.has(f[9])).map((f) => `${name} ${f[1]}`));
  const unix = rows('unix').filter((f) => f[3] === '00010000' && held.has(f[6])).map((f) => f[7] || '(no name)');
  return { tcp, unix };
}
