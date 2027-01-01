// A WORKER THAT A MOUNTED SERVICE INSTALLED ANSWERS FOR ITS OWN MOUNT (the refactor, line C). Since src/server/path-mounts.js hands on no wider reach, a browser
// installs none beyond `/svc/<name>/`; one that was installed before that stays, with its old script, and the browser updates it no more. This page sends it away
// as it opens: what was installed FROM a mount and answers for anything outside that mount, and nothing else. A published page's own worker (/p/sw.js) stays, and
// so does a service's own. It stops answering at the page's next load.
const MOUNT = /^(\/svc\/[^/]+\/)/;
const pathOf = (url) => { try { return new URL(String(url)).pathname; } catch { return ''; } };
/** is this one of those? `reg` = a ServiceWorkerRegistration */
export function isStray(reg) {
  const w = reg && (reg.active || reg.waiting || reg.installing), mount = w ? MOUNT.exec(pathOf(w.scriptURL)) : null;
  return !!mount && !pathOf(reg.scope).startsWith(mount[1]);
}
/** → how many were sent away. `of` = () => navigator.serviceWorker: absent over plain http, and in a closed frame the reading of it alone throws, so it is read in here */
export async function sendStrayWorkersAway(of) {
  let n = 0; try { const workers = of(); if (!workers || typeof workers.getRegistrations !== 'function') return 0; for (const reg of await workers.getRegistrations()) if (isStray(reg) && await reg.unregister()) n++; } catch { /* a browser that will not say has none that this page could send away */ }
  return n;
}
