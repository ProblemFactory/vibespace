// AN OLDER PAGE THE HUB DRAWS BY ITSELF (lane lg-vault-file, 主开发 r18016): while one ask is answered, the lane of the walk has no page for it, as when its worker is gone, so the page is
// E1's slab and says `cards: 'lane'`. Every other ask out at the same time has its walk. For the suites that read one page by both roads (test-page-as-held, test-page-own-cards,
// test-history-floor, test-chat-floor, test-read-once-pages, test-read-once-asks). `CX` = the tree's src/adapters/codex.js, whose road to the worker every page takes.
import { AsyncLocalStorage } from 'node:async_hooks';

const OUT = new AsyncLocalStorage(), LAID = new WeakSet();
/** `fn`'s own asks, and what they wait for, find the lane out; → what `fn` answers */
export const laneOut = (CX, fn) => {
  if (!LAID.has(CX)) {
    LAID.add(CX); const real = CX.transcriptConvertAsync;
    CX.transcriptConvertAsync = (fp, backend, q, ...more) => (OUT.getStore() && q && q.kind === 'range' ? Promise.resolve({ noPass: 'lane' }) : real(fp, backend, q, ...more));
  }
  return OUT.run(true, fn);
};
