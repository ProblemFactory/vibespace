// A WHOLE LIST SAVED OVER WHAT ITS PAGE READ (row B-708a): a suite that gives through the page's own doors sends, as the page does, the stamp of the lists it read. `grainBase(read, path)`: the
// stamp of the account, the rule or the conversation a write's path names, as it stands now. `read(path)` → the parsed answer of a GET there (a suite's own way in). Not a suite.
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('../src/channel-filter.js');
const stampOf = (g) => F.grainStamp({ access: (g && g.access) || [], watchers: (g && g.watchers) || [], except: (g && g.except) || [], watchExcept: (g && g.watchExcept) || [], pattern: (g && g.pattern) || null });
export async function grainBase(read, path) {
  const adapter = /^\/api\/channels\/adapters\/([^/]+)(?:\/patterns\/([^/]+))?/.exec(path), conv = adapter ? null : /^\/api\/channels\/([^/]+)\/([^/]+)\//.exec(path);
  if (!adapter && !conv) throw new Error(`grain-base: no grain in ${path}`);
  if (conv) { const v = await read(`/api/channels/${conv[1]}/${conv[2]}`); return stampOf(v && v.conversation && v.conversation.own); }
  const v = await read(`/api/channels/adapters/${adapter[1]}/view`), a = (v && v.adapter) || {};
  return stampOf(adapter[2] ? (a.patterns || []).find((p) => p.id === decodeURIComponent(adapter[2])) : a.accountGrain);
}
/** A grant saved as its page saves it: `put(base)` over no row; where one stands, the refusal hands it over and the save goes over that. `codeOf(answer)` → its body. */
const { rowStamp } = createRequire(import.meta.url)('../src/grant-save.js');
export async function overWhatStands(put, bodyOf = (r) => (r && r.j) || {}) {
  const r = await put(''), b = bodyOf(r);
  return b.code === 'list_changed' && 'row' in b ? put(rowStamp(b.row)) : r;
}
