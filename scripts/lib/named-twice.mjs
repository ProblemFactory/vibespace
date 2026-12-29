// named-twice.mjs — ONE NAME, TWICE IN ONE PLACE: THE LATER REPLACES THE EARLIER, AND NOBODY SAYS SO (主开发 r12144 (4) / r12149, r19318; lane bl-ci).
// PURE: a tree of acorn's in, rows out; no fs, no git, no clock.
//
// Why: two lanes put a line of one name into the same table; git lays both without a word, and the language keeps the last. Once it was a counter, once a
// red copy of a suite; it could be a route or a word of the product. Readers: scripts/test-undeclared-names.mjs (the keys of every product file, with a
// ledger that only falls), scripts/tip-check.mjs part N (every script a range changed).
//
// THREE PLACES. 'key': an object literal's plain keys, an identifier's name or a literal's value. 'member': a class's own names, the static ones apart.
// 'function': two functions declared under one name in one function's body, or at the top of one script (a block's own two are a syntax error in strict code).
// NO FINDING: a getter beside its setter; a spread; a computed key; __proto__; one name in two literals, in two classes, in two functions; a constructor.
const SKIP = new Set(['loc', 'start', 'end', 'type', 'range']);
const nameOf = (k) => (!k ? null : k.type === 'Identifier' ? k.name : k.type === 'PrivateIdentifier' ? `#${k.name}` : k.type === 'Literal' ? String(k.value) : null);
const PAIR = { get: 'set', set: 'get' };
/** The rows of one place: each name met again → { place, name, at, first }, `at` where it stands again, `first` where it stood before (what is lost). */
function again(place, list, out) {
  const seen = new Map();   // name → { kind → where }
  for (const { name, kind, at } of list) {
    const was = seen.get(name);
    if (!was) { seen.set(name, new Map([[kind, at]])); continue; }
    if (PAIR[kind] && was.size === 1 && was.has(PAIR[kind])) { was.set(kind, at); continue; }   // the other half of the pair
    out.push({ place, name, at, first: Math.max(...was.values()) }); was.set(kind, at);
  }
}
/** Every name that stands twice in one place of the tree, in the text's order. The whole tree is read: page code and the bodies of functions too. */
export function namedTwice(ast) {
  const out = [], stack = [ast];
  while (stack.length) {
    const n = stack.pop();
    if (!n || typeof n !== 'object') continue;
    if (Array.isArray(n)) { for (const x of n) stack.push(x); continue; }
    if (n.type === 'ObjectExpression') again('key', n.properties.filter((p) => p.type === 'Property' && !p.computed).map((p) => ({ name: nameOf(p.key), kind: p.kind, at: p.start })).filter((p) => p.name !== null && p.name !== '__proto__'), out);
    if (n.type === 'ClassBody') again('member', n.body.filter((m) => m.key && !m.computed && m.kind !== 'constructor').map((m) => ({ name: `${m.static ? 'static ' : ''}${nameOf(m.key)}`, kind: m.kind || 'field', at: m.start })), out);
    const body = n.type === 'Program' ? n.body : /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type) && n.body.type === 'BlockStatement' ? n.body.body : null;
    if (body) again('function', body.filter((s) => s.type === 'FunctionDeclaration' && s.id).map((s) => ({ name: s.id.name, kind: 'function', at: s.start })), out);
    for (const k of Object.keys(n)) if (!SKIP.has(k)) { const v = n[k]; if (v && typeof v === 'object') stack.push(v); }
  }
  return out.sort((a, b) => a.at - b.at);
}
