// scripts/lib/no-process.mjs — 主开发 r11152: A PLANTED PROCESS NUMBER IS ONE NO PROCESS CAN HOLD, ON THIS MACHINE, NOW OR LATER IN
// THE RUN. A suite that plants a made-up process number (a «gone» browser or daemon, a dead run's lock, a FAKE child handle the product
// may look up or signal) takes it HERE: past the kernel's own limit, read once from /proc/sys/kernel/pid_max, and past 2^22 (the largest
// limit a Linux kernel takes, so a limit raised later in the run cannot reach it). A liveness look at such a number answers «no such
// process», and a signal to it or to its group reaches nobody. Never a number picked by hand inside the live range: the test machine's
// numbers run through the millions (test-keeper-sweep-yields' 4100001.. went red there, lane hub-loop-stalls' gate
// 6e50e30a7-20261210121051-both), and a fake child's number reached a real SIGKILL of its group (test-vault-run-seal's 99001 and 99013,
// the vault door's group kill at every run's end). The product takes such a number (its guards ask an integer above 1); Node's
// process.kill refuses 2^31 and above, so none is handed out there.
import fs from 'node:fs';

const KERNEL_MAX = 2 ** 22;
/** the kernel's own limit as read now (a process number is always below it), or 2^22 where it cannot be read */
export const PID_LIMIT = (() => {
  try { const n = Number(String(fs.readFileSync('/proc/sys/kernel/pid_max', 'utf8')).trim()); return Number.isSafeInteger(n) && n > 1 ? n : KERNEL_MAX; } catch { return KERNEL_MAX; }
})();
/** the first number no process can hold: past both the limit read and the largest limit a kernel takes */
export const NO_PROCESS_FROM = Math.max(PID_LIMIT, KERNEL_MAX);
/** the k-th number no process can hold (k = 0, 1, 2 …) */
export function noProcessPid(k = 0) {
  const n = NO_PROCESS_FROM + Number(k);
  if (!Number.isSafeInteger(n) || n < NO_PROCESS_FROM || n >= 2 ** 31) throw new RangeError(`noProcessPid(${k}): ${n} is not a number past the kernel's limit and under 2^31`);
  return n;
}
