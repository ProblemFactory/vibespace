'use strict';
// A HELPER THREAD ASKS ITS DISK ITSELF (row B-e5ba, 主开发 r19344, lane hub-loop-stalls). The hub's helper threads have an `fs` of their own, but what its promises ask stands in one of the
// 32 file threads that the WHOLE hub shares (UV_THREADPOOL_SIZE), past the gate in front of a drive (src/server/drive-gate.js), which knows the main thread's calls alone. Three pictures of a
// record and four rows of a channel's archive stood there at once, for each thread ended at its deadline again. `install()` in such a thread puts its three asks (open, stat, readdir, and what
// an open file is asked) into that thread: a disk that does not answer holds the thread that asked, and nobody else. One ask at a time; between two the thread takes its messages, so an answer
// for a person still goes ahead of a long walk. Never on the hub's own thread (it refuses): there each of these would hold the hub.
const { isMainThread } = require('worker_threads');

const turn = () => new Promise((r) => setImmediate(r));
/** the three asks over an `fs`, done where they are called; an error comes as fs.promises gives it, by its code. PURE over the `fs` handed in */
function own(fs) {
  const here = (ask) => async (...args) => { await turn(); return ask(...args); };
  const file = (fd) => ({ fd, stat: here(() => fs.fstatSync(fd)), read: here((buffer, offset, length, position) => ({ bytesRead: fs.readSync(fd, buffer, offset, length, position), buffer })), close: here(() => fs.closeSync(fd)) });
  return { open: here((p, flags) => file(fs.openSync(p, flags))), stat: here((p) => fs.statSync(p)), readdir: here((p) => fs.readdirSync(p)) };
}

let done = false;
/** this thread's fs.promises from now on → whether it stands (once a thread) */
function install() {
  if (isMainThread) return false;
  if (!done) { const fs = require('fs'); Object.assign(fs.promises, own(fs)); done = true; }
  return true;
}

module.exports = { install, own };
