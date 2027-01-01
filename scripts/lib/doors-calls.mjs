// WHAT THE PAGE'S OWN CODE ASKS THE HUB FOR, and which door serves it (from scripts/test-launcher-route-census.mjs, whose place scripts/test-doors.mjs ④ took:
// rel254 verify F1). PURE over texts: every path literal under /api/desktop/ and /api/agent/ that the page hands to fetchJson, fetch, EventSource or streamUrl.
const PREFIX_RE = /^\/api\/(desktop|agent)\//;

/** A string / template literal starting at text[i] (a quote) → { body, end } — `${…}` kept balanced (nested literals too). */
function literalAt(text, i) {
  const q = text[i];
  let j = i + 1, body = '';
  while (j < text.length && text[j] !== q) {
    if (text[j] === '\\') { body += text.slice(j, j + 2); j += 2; continue; }
    if (q === '`' && text[j] === '$' && text[j + 1] === '{') {
      let depth = 1, k = j + 2;
      while (k < text.length && depth) { const c = text[k]; if (c === '{') depth++; else if (c === '}') depth--; else if (c === '`' || c === "'" || c === '"') { k = literalAt(text, k).end; continue; } k++; }
      body += text.slice(j, k); j = k; continue;
    }
    if (q !== '`' && text[j] === '\n') break;
    body += text[j]; j++;
  }
  return { body, end: j + 1 };
}
/** A literal's path → its alternatives, normalised: `${…}` alone in a segment = `:id` (a ternary of two words = both words);
 *  `${…}` glued after a segment (a query builder) and anything from `?` are dropped. */
export function pathsOf(body) {
  const parts = body.split(/(\$\{(?:[^{}]|\{[^{}]*\})*\})/);
  let outs = [''];
  for (const p of parts) {
    if (!p.startsWith('${')) { outs = outs.map((o) => o + p); continue; }
    const tern = /^\$\{\s*[\w.!() ]+\?\s*'([\w.-]*)'\s*:\s*'([\w.-]*)'\s*\}$/.exec(p);
    outs = outs.flatMap((o) => (o.endsWith('/') ? (tern ? [o + tern[1], o + tern[2]] : [o + ':id']) : [o + '\u0000']));
  }
  return [...new Set(outs.map((o) => o.split('?')[0].split('\u0000')[0]).filter((o) => PREFIX_RE.test(o)))];
}
/** Every client call: { file, line, method, path }. */
export function clientCalls(files) {
  const out = [];
  const CALL_RE = /\b(fetchJson|fetch|EventSource|streamUrl)\s*\(\s*/g;
  for (const { file, text } of files) {
    for (let m; (m = CALL_RE.exec(text));) {
      const i = m.index + m[0].length;
      if (!['`', "'", '"'].includes(text[i])) continue;
      const lit = literalAt(text, i);
      const tail = text.slice(lit.end, text.indexOf('\n', lit.end) === -1 ? text.length : text.indexOf('\n', lit.end));
      const mm = /method:\s*'(\w+)'/.exec(tail);
      const method = m[1] === 'EventSource' ? 'GET' : mm ? mm[1].toUpperCase() : /^\s*,\s*POST_JSON\(/.test(tail) ? 'POST' : 'GET';
      for (const p of pathsOf(lit.body)) out.push({ file, line: text.slice(0, m.index).split('\n').length, method, path: p });
    }
  }
  return out;
}
const segs = (p) => p.replace(/\/+$/, '').split('/');
// a client `:id` matches a route parameter only; a client LITERAL matches the same literal only (a literal the router
// leaves to a `:param` route is what .254 shipped: adopt-prefill fell into GET …/apps/:id ⇒ 404 "no desktop app adopt-prefill")
const matches = (c, r) => { const a = segs(c), b = segs(r); return a.length === b.length && a.every((x, i) => (x === ':id' ? b[i].startsWith(':') : x === b[i])); };
const loose = (c, r) => { const a = segs(c), b = segs(r); return a.length === b.length && a.every((x, i) => b[i].startsWith(':') || x === b[i]); };
/** Paths served OUTSIDE a router (a WebSocket upgrade) — each proved by a grep of its handler file, never assumed. */
const UPGRADES = [{ method: 'GET', path: '/api/desktop/:id/stream', file: 'src/server/desktop-stream.js', proof: /`\/api\/desktop\/\$\{id\}\/stream`/ }];
/** THE CENSUS: each client call → the route that serves it — Express order: the FIRST registered match wins. */
export function served(client, routes, read) {
  return client.map((c) => {
    const up = UPGRADES.find((u) => u.method === c.method && u.path === c.path && u.proof.test(read(u.file)));
    if (up) return { ...c, servedBy: `${up.file} (WebSocket upgrade)`, why: null };
    const first = routes.find((r) => r.method === c.method && loose(c.path, r.path)); // Express: the FIRST registered match takes the request
    const exact = first && matches(c.path, first.path) ? first : routes.find((r) => r.method === c.method && matches(c.path, r.path));
    const why = !exact ? (first ? `only ${first.method} ${first.path} (${first.file}:${first.line}) would take it — a literal no router names` : 'no router serves it') : first !== exact ? `swallowed by ${first.method} ${first.path} (${first.file}:${first.line}) registered before ${exact.path}` : null;
    return { ...c, servedBy: why ? null : `${exact.file}:${exact.line} ${exact.method} ${exact.path}`, why };
  });
}
