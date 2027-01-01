// WHO GETS BY: a handler walked as one caller would meet it (the register of doors: scripts/lib/doors-model.mjs, scripts/test-doors.mjs). PURE, text only.
// Each question «who asks» has an answer for each of the CALLERS below; everything else is not known, and where a test is not known BOTH its ways are
// walked. So a door is «our own page» only where NO way leads another caller to the work: a check that is asked beside a setting, turned round, caught and
// let by, or answered before it is asked leaves a way open, and the walk finds it. What the walk does not understand counts as a way on, never as a refusal.
//   refused   an answer of 400 or more; one that says ok: false and gives nothing else; a throw; an end inside what the question decided, with nothing done there · served   any other answer, and
//             whatever is done behind a refusal that nobody returned from
// What is done before the question, on a way that is refused then, is told where it is a statement of its own (`early`); work whose answer is kept (`const r = make(…)`) is not. Nor is work in the words of a refusal (`json({ was: remove(id) })`) or in a `finally`, nor that a question was put
// to another request than the one that came. A helper that is not in reach, handed the
// answer of a question (`engine.act({ pressed: pressOf(req) })`): whether that one refuses is not known, so it is counted as letting by whoever gets as far.
const isFn = (n) => !!n && /Function/.test(n.type);
/** agent: hands a conversation's token, and says whatever a page says · script: signed in, and says of no page that it is ours · other: a page that the browser says is not ours · person: our own page */
export const CALLERS = Object.freeze(['agent', 'script', 'other', 'person']);
const L = (v, q = false) => ({ k: 'L', v, q }), U = { k: 'U' }, UQ = { k: 'U', q: true }, RES = { k: 'RES' }, LIST = { k: 'O', p: {} }, verdict = (ok) => ({ k: 'O', q: true, p: { ok: L(ok, true) } });
const by = (agent, script, other, person) => ({ agent, script, other, person });
/** what each question answers, by caller: scripts/test-doors.mjs asks the questions themselves (src/write-origin.js, src/routes/vault.js) and holds this to what they say. Of a request that passed the gate: requestAuthed says yes */
export const ANSWERS = Object.freeze({
  personVerdict: by(verdict(false), verdict(false), verdict(false), verdict(true)), lookVerdict: by(verdict(false), verdict(true), verdict(false), verdict(true)), pageVerdict: by(verdict(true), verdict(false), verdict(false), verdict(true)),
  ownerPageWhy: by(L('bearer', true), L('no-browser', true), L('cross-site', true), L(null, true)), pressOf: by(L(null, true), L(null, true), L(null, true), { k: 'O', q: true, p: {} }),
  isAnyBearer: by(L(true, true), L(false, true), L(false, true), L(false, true)), pressBearer: by(L(true, true), L(false, true), L(false, true), L(false, true)), isAgentBearer: by(L(true, true), L(false, true), L(false, true), L(false, true)),
  requestAuthed: by(L(true, true), L(true, true), L(true, true), L(true, true)),
  personOfUpgrade: by(L(false, true), L(false, true), L(false, true), L(true, true)), _personPage: by(L(false, true), L(false, true), L(false, true), L(true, true)),
});
const truth = (v) => (v.k === 'L' ? !!v.v : v.k === 'O' || v.k === 'C' || v.k === 'RES' || v.k === 'P' ? true : null);
const KEYS = new WeakMap(), IDS = new Map(), idOf = (t) => { let n = IDS.get(t); if (n === undefined) IDS.set(t, n = IDS.size); return n; };
const envKey = (env) => { let k = KEYS.get(env); if (k === undefined) KEYS.set(env, k = idOf([...env].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, v]) => `${n}=${keyOf(v)}`).join())); return k; };   // a set of names is never changed, only copied: its words are put together once, and stand for a number
const keyOf = (v) => (v.k === 'L' ? `L${typeof v.v}${v.v}` : v.k === 'O' ? `O${v.at || ''}${v.more ? '+' : ''}{${Object.keys(v.p).sort().map((x) => `${x}:${keyOf(v.p[x])}`).join()}}` : v.k === 'C' ? `C${v.f.rel}:${v.node.start}[${envKey(v.env)}]` : v.k === 'P' ? `P(${keyOf(v.v)})` : v.k) + (v.q ? '?' : '');
const MOST = 32, DEEP = 7, ANSWER = /^(?:json|send|end|sendFile|redirect|render|download|jsonp|sendStatus|write|writeHead)$/, SAYS_NO = /^(?:fail|bad|refuse|refused|deny|no|failVerdict|refuseHeld)$/;

/** `meant(f, callee)`: the function a call means → { f, node } | null · `asksOf(f, node)`: does anything in there ask who it is · `questionOf(f, name)`: which question that name is, or null · `notes(f, name)`: reads the caller and refuses nobody · `known(f, call)`: what that call tells, anybody may hear */
export function walkerOf({ walk, meant, asksOf, questionOf, notes, bearer, head = () => false, known = () => false }) {
  const memo = new Map(), busy = new Set(); let who = 'person', verb = null;
  const st0 = () => ({ env: new Map(), ans: null, at: null, asked: false, did: false, work: null, stir: false });
  const sk = (s) => `${s.ans}|${s.ans === 'refused' ? s.at : ''}|${s.asked}|${s.did}|${!!s.work}|${s.stir}|${envKey(s.env)}`;
  const once = (list, key) => { if (list.length < 2) return list; const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
  /** TOO MANY WAYS: none is cut off. What was known of names is given up (but which one is the answer, and which are functions), which only opens more */
  const less = (s) => ({ ...s, env: new Map([...s.env].filter(([, v]) => v.k === 'RES' || v.k === 'C')) }), dim = (v) => (v.k === 'RES' || v.k === 'C' ? v : v.q ? UQ : U);
  const thin = (states) => { const s = once(states, sk); return s.length <= MOST ? s : once(s.map(less), sk); };
  const few = (list) => { const key = (x) => `${keyOf(x.v)}#${sk(x.s)}`, l = once(list, key); return l.length <= MOST * 2 ? l : once(l.map((x) => ({ ...x, v: dim(x.v), s: less(x.s) })), key); };
  const plain = (v) => (v.k === 'L' && !v.q && typeof v.v !== 'boolean' && v.v !== null && v.v !== undefined);   // a word or a number: who asks is not in it
  const set = (s, n, v) => { if (plain(v)) v = U; if (v.k === 'U' && !v.q && !s.env.has(n)) return s; if (s.env.has(n) && keyOf(s.env.get(n)) === keyOf(v)) return s; const env = new Map(s.env); env.set(n, v); return { ...s, env }; };
  /** WHAT IS NOT NAMED AGAIN IS LET GO: two states that differ only in names nobody asks for any more are one. `tail(node)`: where each name stands for the last time in there */
  const TAIL = new WeakMap(), tail = (node) => { let m = TAIL.get(node); if (!m) { m = new Map(); walk(node, (n) => { if (n.type === 'Identifier' && !(m.get(n.name) > n.start)) m.set(n.name, n.start); }); TAIL.set(node, m); } return m; };
  const only = (env, keep) => { let all = true; for (const n of env.keys()) if (!keep(n)) { all = false; break; } return all ? env : new Map([...env].filter(([n]) => keep(n))); };
  const trim = (s, last, from) => { const env = only(s.env, (n) => last.get(n) >= from); return env === s.env ? s : { ...s, env }; };
  const answer = (s, a, c, n) => (s.ans ? s : { ...s, ans: a, at: `${c.f.rel}:${n.start}:${n.end}` });
  const no = (v) => v.k === 'O' && v.p.ok && v.p.ok.k === 'L' && v.p.ok.v === false;   // an answer that says ok: false
  /** `{ ok: false, rows: all() }`: what stands in the other cells is given, whatever the first one says: a call, or a name that has nothing to do with the answer of the question. Words of a refusal are not */
  const WORDS = /^(?:ok|error|code|why|reason|message|cls|status)$/;
  const gives = (e, s) => { let yes = false; walk(e, (n, up) => { const over = up[up.length - 1]; if (n.type === 'CallExpression') yes = true; else if (n.type === 'Identifier' && !(over && over.type === 'MemberExpression' && over.property === n && !over.computed) && !(over && over.type === 'Property' && over.key === n && !over.computed) && n.name !== 'undefined' && !(s.env.has(n.name) && s.env.get(n.name).q)) yes = true; }); return yes; };

  /** one expression → [{ v: what it is, s: the state behind it }], one for each way */
  function ev(e, s, c) {
    if (!e) return [{ v: L(undefined), s }];
    const then = (list, fn) => few(list.flatMap((x) => fn(x.v, x.s)));
    switch (e.type) {
      case 'Literal': return [{ v: e.regex ? U : L(e.value), s }];
      case 'Identifier': { if (e.name === 'undefined') return [{ v: L(undefined), s }]; if (s.env.has(e.name)) return [{ v: s.env.get(e.name), s }]; if (e.name === 'res') return [{ v: RES, s }]; const h = meant(c.f, e); return [{ v: h ? { k: 'C', node: h.node, f: h.f, env: new Map() } : U, s }]; }
      case 'ArrowFunctionExpression': case 'FunctionExpression': { const named = tail(e); return [{ v: { k: 'C', node: e, f: c.f, env: only(s.env, (n) => named.has(n)) }, s }]; }
      case 'AwaitExpression': case 'YieldExpression': return ev(e.argument, s, c).map((x) => (x.v.k === 'P' ? { v: x.v.v, s: x.s } : x)); case 'SpreadElement': return ev(e.argument, s, c);
      case 'ChainExpression': case 'ParenthesizedExpression': return ev(e.expression, s, c);
      case 'SequenceExpression': return e.expressions.reduce((list, x) => then(list, (_, s2) => ev(x, s2, c)), [{ v: U, s }]);
      case 'UnaryExpression': return then(ev(e.argument, s, c), (v, s2) => { const t = truth(v); return [{ v: e.operator === '!' ? (t === null ? (v.q ? UQ : U) : L(!t, v.q)) : e.operator === 'void' ? L(undefined) : v.q ? UQ : U, s: s2 }]; });
      case 'LogicalExpression': return then(ev(e.left, s, c), (v, s2) => {
        const t = e.operator === '??' ? (v.k === 'L' ? v.v != null : truth(v) === true ? true : null) : truth(v), stays = e.operator === '&&' ? t === false : t === true, q = (x) => (v.q && !x.q ? { ...x, q: true } : x), rest = (s3) => ev(e.right, s3, c).map((x) => ({ v: q(x.v), s: x.s }));
        if (t === null) return [{ v: e.operator === '&&' ? L(false, v.q) : e.operator === '||' ? L(true, v.q) : v, s: s2 }, ...rest(s2)]; return stays ? [{ v, s: s2 }] : rest(s2); });
      case 'ConditionalExpression': return then(ev(e.test, s, c), (v, s2) => { const t = truth(v), q = (list) => list.map((x) => ({ v: v.q && !x.v.q ? { ...x.v, q: true } : x.v, s: x.s })); return [...(t !== false ? q(ev(e.consequent, s2, c)) : []), ...(t !== true ? q(ev(e.alternate, s2, c)) : [])]; });
      case 'BinaryExpression': return then(ev(e.left, s, c), (a, s2) => then(ev(e.right, s2, c), (b, s3) => { const q = !!(a.q || b.q), eq = /^[!=]==?$/.test(e.operator); if (eq && a.k === 'L' && b.k === 'L') { const same = e.operator.length === 3 ? a.v === b.v : a.v == b.v; return [{ v: L(e.operator[0] === '=' ? same : !same, q), s: s3 }]; } /* eslint-disable-line eqeqeq */ if (eq && b.k === 'L' && b.v == null && truth(a) === true) return [{ v: L(e.operator[0] === '!', q), s: s3 }]; return [{ v: q ? UQ : U, s: s3 }]; }));
      case 'AssignmentExpression': return then(ev(e.right, s, c), (v, s2) => [{ v, s: e.left.type === 'MemberExpression' && !e.left.computed && e.left.object.type === 'Identifier' && s2.env.has(e.left.object.name) && s2.env.get(e.left.object.name).k === 'O' ? set(s2, e.left.object.name, { ...s2.env.get(e.left.object.name), at: undefined, p: { ...s2.env.get(e.left.object.name).p, [e.left.property.name]: v } }) : e.left.type === 'Identifier' ? set(s2, e.left.name, e.operator === '=' ? v : v.q ? UQ : U) : e.left.type === 'ObjectPattern' ? spread(e.left, v, s2) : s2 }]);
      case 'ObjectExpression': { let list = [{ v: { k: 'O', p: {} }, s }]; for (const p of e.properties) { if (p.type === 'SpreadElement' && p.argument.type === 'CallExpression' && known(c.f, p.argument)) continue; if (p.type === 'SpreadElement') { list = then(list, (o, s2) => ev(p.argument, s2, c).map((x) => ({ v: { ...o, q: o.q || x.v.q, p: { ...o.p, ...(x.v.k === 'O' ? x.v.p : { ok: x.v.q ? UQ : U }) }, more: o.more || (x.v.k === 'O' ? x.v.more : !x.v.q && !(x.v.k === 'L' && !x.v.v)) }, s: x.s }))); continue; } const n = !p.computed && (p.key.name ?? p.key.value); if (!WORDS.test(n || '')) list = list.map((x) => (x.v.more || !gives(p.value, x.s) ? x : { v: { ...x.v, more: true }, s: x.s })); if (!['ok', 'error', 'code'].includes(n) || isFn(p.value)) { if (!isFn(p.value)) list = then(list, (o, s2) => ev(p.value, s2, c).map((x) => ({ v: o, s: x.s }))); continue; } list = then(list, (o, s2) => ev(p.value, s2, c).map((x) => ({ v: { ...o, p: { ...o.p, [n]: x.v } }, s: x.s }))); } return list.map((x) => (no(x.v) ? { v: { ...x.v, at: `${c.f.rel}:${e.start}` }, s: x.s } : x)); }
      case 'ArrayExpression': return e.elements.reduce((list, x) => then(list, (_, s2) => (x ? ev(x, s2, c).map((y) => ({ v: LIST, s: y.s })) : [{ v: LIST, s: s2 }])), [{ v: LIST, s }]);
      case 'TemplateLiteral': return e.expressions.reduce((list, x) => then(list, (_, s2) => ev(x, s2, c).map((y) => ({ v: U, s: y.s }))), [{ v: U, s }]);
      case 'MemberExpression': { const n = !e.computed && e.property.name; if (n === '_personPage') return [{ v: ANSWERS._personPage[who], s }]; if (n === 'method' && verb && e.object.type === 'Identifier' && e.object.name === 'req') return [{ v: L(verb), s }]; return then(ev(e.object, s, c), (v, s2) => [v.k === 'RES' && /^(?:headersSent|writableEnded|finished)$/.test(n || '') ? { v: L(!!s2.ans), s: s2 } : { v: v.k === 'O' && n && v.p[n] ? v.p[n] : v.k === 'O' && v.q && n === 'ok' ? UQ : v.q ? UQ : U, s: s2 }]); }
      case 'NewExpression': case 'CallExpression': return call(e, s, c);
      default: return [{ v: U, s }];
    }
  }
  const spread = (pat, v, s) => { for (const p of pat.properties) { const t = p.type === 'Property' ? (p.value.type === 'AssignmentPattern' ? p.value.left : p.value) : null; if (t && t.type === 'Identifier') s = set(s, t.name, v.k === 'O' && v.p[p.key.name] ? v.p[p.key.name] : v.q ? UQ : U); } return s; };

  function call(e, s, c) {
    const callee = e.callee.type === 'ChainExpression' ? e.callee.expression : e.callee, name = callee.type === 'Identifier' ? callee.name : callee.type === 'MemberExpression' && !callee.computed ? callee.property.name : null;
    if (bearer(callee)) return [{ v: L(who === 'agent', true), s }];
    if (name === 'next' && callee.type === 'Identifier') return [{ v: U, s: answer(s, 'served', c, e) }];   // on to the handler behind it
    const q = name && questionOf(c.f, name, callee); if (q) return [{ v: (ANSWERS[q] || { [who]: U })[who], s }];
    if (name && (name === 'bind' || notes(c.f, name))) return [{ v: U, s }];
    // what it is called on, then its arguments, left to right
    let list = callee.type === 'MemberExpression' ? ev(callee.object, s, c).map((x) => ({ on: x.v, args: [], s: x.s })) : callee.type === 'Identifier' ? [{ on: s.env.get(callee.name) || U, args: [], s }] : ev(callee, s, c).map((x) => ({ on: x.v, args: [], s: x.s }));
    for (const a of e.arguments) { const key = (x) => `${keyOf(x.on)}#${x.args.map(keyOf).join()}#${sk(x.s)}`; list = once(list.flatMap((x) => ev(a, x.s, c).map((y) => ({ on: x.on, args: [...x.args, y.v], s: y.s }))), key); if (list.length > MOST * 2) list = once(list.map((x) => ({ on: dim(x.on), args: x.args.map(dim), s: less(x.s) })), key); }
    return few(list.flatMap(({ on, args, s: s2 }) => {
      if (on.k === 'RES' && name) return answers(e, callee, name, args, s2, c, on.st);
      if (on.k === 'C' && (callee.type !== 'MemberExpression' || name === 'call' || name === 'apply')) return into({ f: on.f, node: on.node, env: on.env }, name === 'call' ? args.slice(1) : args, s2);
      const to = callee.type === 'Identifier' && s2.env.has(callee.name) ? null : meant(c.f, callee);
      if (to && to.node !== c.fn && (c.top || args.some(tells) || asksOf(to.f, to.node))) return into({ ...to, no: SAYS_NO.test(name || '') }, args, s2).map((x) => (!s2.ans && x.s.ans ? { ...x, s: { ...x.s, at: `${x.s.at}<${c.f.rel}:${e.start}` } } : x));
      return beyond(name, e, args, s2, c);
    }));
  }
  /** res.…: a header is no answer; `res.status(403).json(…)` is one, and so is `res.json(…)` */
  function answers(e, callee, name, args, s, c, was) {
    if (name === 'status' || name === 'type' || name === 'set' || name === 'header' || name === 'setHeader' || !ANSWER.test(name)) return [{ v: name === 'status' ? { k: 'RES', st: statusOf(e.arguments[0], args[0], c.f) } : callee.object.type === 'CallExpression' ? { k: 'RES', st: was } : name === 'on' || name === 'once' ? U : RES, s }];
    const st = was || chained(callee.object, c.f), body = args[0], refused = name === 'sendStatus' ? statusOf(e.arguments[0], args[0], c.f) === 'no' : st === 'no' || (st === 'open' && c.no) || (!!body && !body.more && (no(body) || (st === 'open' && body.k === 'O' && !!body.p.error)));
    const t = answer(s, refused ? 'refused' : 'served', c, e); return [{ v: U, s: refused && !s.ans && body && body.at ? { ...t, at: `${t.at}+${body.at}` } : t }];
  }
  const statusOf = (e, v, f) => { const all = (x) => (x.type === 'MemberExpression' && x.computed && x.object.type === 'Identifier' && f.tables.get(x.object.name) ? f.tables.get(x.object.name) : x.type === 'ConditionalExpression' ? [...all(x.consequent), ...all(x.alternate)] : x.type === 'LogicalExpression' ? [...all(x.left), ...all(x.right)] : [x.type === 'Literal' ? x.value : null]), ns = e && !(e.type === 'Identifier' && v && v.k === 'L') ? all(e) : [v && v.v]; return ns.every((n) => typeof n === 'number' && n >= 400) ? 'no' : ns.every((n) => typeof n === 'number' && n < 400) ? 'yes' : 'open'; };
  const chained = (o, f) => { let x = o; while (x && x.type === 'CallExpression' && x.callee.type === 'MemberExpression') { if (x.callee.property.name === 'status') return statusOf(x.arguments[0], null, f); x = x.callee.object; } return 'yes'; };
  /** a function that is not in reach: what it is handed it may call, and an answer handed to it is given */
  function beyond(name, e, args, s, c) {
    let list = [s]; for (const a of args) if (a.k === 'C' && tells(a)) list = thin(list.flatMap((x) => [x, ...into(a, [], x).map((y) => y.s)]));   // it may be called, or not
    const res = args.some((a) => a.k === 'RES') || e.arguments.some((a) => a.type === 'Identifier' && a.name === 'next'), says = res && ((name && SAYS_NO.test(name)) || args.some(no) || e.arguments.some((x) => x.type === 'Literal' && typeof x.value === 'number' && x.value >= 400 && x.value < 600));
    return list.map((x) => ({ v: args.some((a) => a.q) ? UQ : U, s: res ? answer(x, says ? 'refused' : 'served', c, e) : x }));
  }
  /** one function, gone into with these arguments → [{ v, s }] */
  function into(to, args, s) {
    const { f, node } = to, key = `${who}|${verb}|${to.no ? 'no' : ''}|${f.rel}|${node.start}|${args.map(keyOf).join()}|${to.env ? envKey(to.env) : ''}`;
    if (busy.has(key) || busy.size > DEEP) return [{ v: args.some((a) => a.q) ? UQ : U, s: args.some((a) => a.k === 'RES') ? answer(s, 'served', { f }, node) : s }];
    if (!memo.has(key)) {
      busy.add(key); const env = new Map(to.env || []); (node.params || []).forEach((p, i) => { const t = p.type === 'AssignmentPattern' ? p.left : p, v = args[i] || (p.type === 'AssignmentPattern' ? null : U); if (t.type === 'Identifier') { if (t.name === 'res' && (!v || v.k === 'U')) env.set('res', RES); else env.set(t.name, v || U); } else if (t.type === 'ObjectPattern' && v) { const x = spread(t, v, { env }); x.env.forEach((y, n) => env.set(n, y)); } });
      const c = { f, fn: node, in: node, no: !!to.no }, from = { ...st0(), env }; let out;
      if (node.body.type !== 'BlockStatement') out = ev(node.body, from, c).map((x) => ({ v: x.v, s: x.s }));
      else { const r = run(node.body.body, [from], c); out = [...r.done, ...r.live.map((x) => ({ v: L(undefined), s: x }))]; }
      const word = (x) => `${keyOf(x.v)}|${x.ans}|${x.ans === 'refused' ? x.at : ''}|${x.asked}|${x.did}|${!!x.work}`, ends_ = once(out.map((x) => ({ v: x.v, ans: x.s.ans, at: x.s.at, asked: x.s.asked, did: x.s.did, work: x.s.work, from: x.at || null })), word);
      memo.set(key, ends_.length <= MOST ? ends_ : once(ends_.map((x) => ({ ...x, v: dim(x.v) })), word)); busy.delete(key);
    }
    return memo.get(key).map((x) => ({ v: node.async && x.v.k !== 'P' ? { k: 'P', v: x.v, q: x.v.q } : x.v, how: x, s: s.ans || !x.ans ? s : { ...s, ans: x.ans, at: x.at } }));
  }

  /** what of a stretch of code bears on who gets by: it asks, it answers, it leaves, or it gives a name another value → { yes, sets }. The rest is passed over */
  const seen = new WeakMap();
  const bears = (f, node) => {
    if (seen.has(node)) return seen.get(node); let yes = false; const sets = new Set();
    walk(node, (n, up) => {
      if (n.type === 'Identifier' && (n.name === 'res' || n.name === 'next')) yes = true;
      else if (/^(?:Return|Throw|Break|Continue)Statement$/.test(n.type)) { if (!up.some((u, i) => isFn(u))) yes = true; }
      else if (n.type === 'MemberExpression' && !n.computed && n.property.name === '_personPage') yes = true;
      else if (n.type === 'VariableDeclarator' && n.init && /^(?:Literal|ObjectExpression|UnaryExpression|ConditionalExpression)$/.test(n.init.type)) yes = true;   // `let r = null;`: what it is where nothing else is put there
      else if (n.type === 'AssignmentExpression') walk(n.left, (x) => { if (x.type === 'Identifier') sets.add(x.name); });
      else if (n.type === 'CallExpression' && !yes) { const c = n.callee, name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null; if (bearer(c) || (name && questionOf(f, name, c))) yes = true; else { const to = meant(f, c); if (to && asksOf(to.f, to.node)) yes = true; } }
    });
    const r = { yes, sets }; seen.set(node, r); return r;
  };
  /** …and a name that holds an answer, read or handed on */
  const reads = (n, live) => { let yes = false; const told = new Set(live.flatMap((s) => [...s.env].filter(([, v]) => tells(v)).map(([k]) => k))); if (!told.size) return false; walk(n, (x) => { if (x.type === 'Identifier' && told.has(x.name)) yes = true; }); return yes; };
  const asksIn = (f, node) => { const c = node.type === 'AwaitExpression' ? node.argument : node; if (c.type !== 'CallExpression') return false; const name = c.callee.name || (c.callee.property && c.callee.property.name); if (bearer(c.callee) || (name && questionOf(f, name, c.callee))) return true; const to = meant(f, c.callee); return !!to && asksOf(to.f, to.node); };   // a question, or a helper that asks one, is no work
  const tells = (v) => v.k === 'RES' || v.q || (v.k === 'C' && bears(v.f, v.node).yes);

  /** a statement that does something: it calls what is neither the answer nor the log → that call, or null */
  const acts = (e) => { let x = e; while (x && /Await|Yield|Chain|Unary/.test(x.type)) x = x.argument || x.expression; if (!x || x.type !== 'CallExpression' || talk(x)) return null; let o = x.callee; while (o.type === 'MemberExpression' || o.type === 'CallExpression') o = o.object || o.callee; return /^(?:res|log|console|next|clearTimeout|clearInterval)$/.test(o.name || '') ? null : x; };
  const worked = (s, n, c) => { const x = !s.ans && !s.work && n.type === 'ExpressionStatement' ? acts(n.expression) : null; return x ? { ...s, work: `${c.f.rel}:${x.start}:${x.end}` } : s; };
  /** `if (!v.ok) res.status(403).json(…);` with no end to it: what is done behind that is done for who was refused */
  const late = (s, e, c) => { if (s.ans === 'refused' && e && e.type === 'AssignmentExpression' && e.left.type === 'MemberExpression') return { ...s, ans: 'served', at: `${c.f.rel}:${e.start}:${e.end}` };
     let x = e; while (x && /Await|Yield|Chain|Unary/.test(x.type)) x = x.argument || x.expression; if (s.ans !== 'refused' || !x || x.type !== 'CallExpression' || talk(x)) return s; let o = x.callee; while (o.type === 'MemberExpression' || o.type === 'CallExpression') o = o.object || o.callee; const again = o.name === 'res' && x.callee.type === 'MemberExpression' && x.callee.object === o && /^(?:json|send|sendFile|download)$/.test(x.callee.property.name); return !again && /^(?:res|log|console|next|clearTimeout|clearInterval)$/.test(o.name || '') ? s : { ...s, ans: 'served', at: `${c.f.rel}:${e.start}:${e.end}` }; };

  /** statements from these states → { live, done: [{ v, s, at }], out: states that left a loop or a switch } */
  function run(body, states, c) {
    let live = states; const done = [], out = [], last = c.in ? tail(c.in) : null;
    for (const n of body) { if (!live.length) break; if (last && live.some((s) => s.env.size)) live = thin(live.map((s) => trim(s, last, n.start))); if (!/^(?:If|Block|Break|Continue|Empty)Statement$/.test(n.type) && !(n.type === 'ReturnStatement' && !n.argument)) live = live.map((s) => (s.stir ? s : { ...s, stir: true })); const b = bears(c.f, n); if (!b.yes && !live.some((s) => s.asked || s.ans === 'refused') && !reads(n, live) && ![...b.sets].some((x) => live.some((s) => s.env.has(x)))) { live = live.map((s) => worked(s, n, c)); continue; } const r = one(n, live, c); live = thin(r.live); done.push(...r.done); out.push(...(r.out || [])); }
    return { live, done, out };
  }
  function one(n, live, c) {
    const done = [], out = [], go = (fn) => ({ live: live.flatMap(fn), done, out }), into_ = (stmt, s) => { const r = run(stmt.type === 'BlockStatement' ? stmt.body : [stmt], [s], c); done.push(...r.done); out.push(...r.out); return r.live; };
    switch (n.type) {
      case 'ExpressionStatement': return go((s0) => { const s = late(s0, n.expression, c); return ev(n.expression, s, c).map((x) => (x.s.asked && !x.s.ans && !talk(n.expression) ? { ...x.s, did: true } : x.s)).map((x) => (x.ans ? x : worked(x, n, c))); });
      case 'VariableDeclaration': return go((s) => n.declarations.reduce((list, d) => thin(list.map((s2) => (d.init && !asksIn(c.f, d.init) ? late(s2.asked && !s2.ans && acts(d.init) ? { ...s2, did: true } : s2, d.init, c) : s2)).flatMap((s2) => (d.init ? ev(d.init, s2, c).map((x) => (d.id.type === 'Identifier' ? set(x.s, d.id.name, x.v) : d.id.type === 'ObjectPattern' ? spread(d.id, x.v, x.s) : x.s)) : [s2]))), [s]));
      case 'ReturnStatement': for (const s0 of live) for (const s of [n.argument ? late(s0, n.argument, c) : s0]) for (const x of n.argument ? ev(n.argument, s, c) : [{ v: L(undefined), s }]) done.push({ v: x.v, s: n.argument && /Call|Await|Yield/.test(n.argument.type) && x.s.asked && !x.s.ans && !no(x.v) && !talk(n.argument) ? { ...x.s, did: true } : x.s, at: `${c.f.rel}:${n.start}` }); return { live: [], done, out };
      case 'ThrowStatement': for (const s of live) done.push({ v: U, s: answer(s, 'refused', c, n) }); return { live: [], done, out };
      case 'BreakStatement': case 'ContinueStatement': return { live: [], done, out: live };
      case 'BlockStatement': return go((s) => into_(n, s));
      case 'IfStatement': return go((s) => (head(n.test) ? [{ v: L(who === 'agent', true), s }] : ev(n.test, s, c)).flatMap(({ v, s: s2 }) => { const t = truth(v), was = s2.asked, inn = { ...s2, asked: was || !!v.q }, back = (list) => list.map((x) => ({ ...x, asked: was, did: s2.did })); return [...(t !== false ? back(into_(n.consequent, inn)) : []), ...(t !== true ? (n.alternate ? back(into_(n.alternate, inn)) : [s2]) : [])]; }));
      case 'TryStatement': { let after = []; for (const s of live) { after.push(...into_(n.block, s)); if (n.handler) after.push(...into_(n.handler.body, s)); } after = thin(after); if (n.finalizer) after = after.flatMap((s) => into_(n.finalizer, s)); return { live: after, done, out }; }
      case 'ForStatement': case 'ForOfStatement': case 'ForInStatement': case 'WhileStatement': case 'DoWhileStatement': { const r = run(n.body.type === 'BlockStatement' ? n.body.body : [n.body], live, c); done.push(...r.done); return { live: [...live, ...r.live, ...r.out], done, out }; }
      case 'SwitchStatement': { const all = []; for (const s of live) { n.cases.forEach((k, i) => { const r = run(n.cases.slice(i).flatMap((x) => x.consequent), [s], c); done.push(...r.done); all.push(...r.live, ...r.out); }); if (!n.cases.some((k) => !k.test)) all.push(s); } return { live: thin(all), done, out }; }
      default: return { live, done, out };
    }
  }

  /** a word of refusal to who asked, over a socket: `send(ws, { type: 'x', error: … })`. Anything else that is done in a branch is work: a fork is no check */
  const talk = (e) => { let x = e, yes = false; while (x && /Await|Yield|Chain|Unary/.test(x.type)) x = x.argument || x.expression; if (!x || x.type !== 'CallExpression') return false; walk(x, (n) => { if (n.type === 'Property' && !n.computed) { const k = n.key.name ?? n.key.value; if (k === 'error' || k === 'refused' || (k === 'ok' && n.value.value === false) || (k === 'type' && /refused|error/.test(String(n.value.value || '')))) yes = true; } }); return yes || SAYS_NO.test(x.callee.name || (x.callee.property && x.callee.property.name) || ''); };

  /** how one caller leaves a handler → { on: some way leads to the work, no: some way refuses it for who it is } */
  const ends = (list, http = false) => { const on = new Set(), no_ = new Set(), mute = new Set(), early = new Map(); for (let { v, s, how = {} } of list) {
    if (v.k === 'P') v = v.v; if (s.ans === 'refused') { no_.add(s.at); if (s.work || how.work) early.set(s.at, s.work || how.work); } else if (s.ans) on.add(s.at); else if (how.asked && !how.did) no_.add(how.from || s.at || 'leaves'); else if (no(v)) no_.add(v.at || how.from || 'says no'); else if (how.still) no_.add(how.from || 'nothing is done'); else (how.did || how.work || !http ? on : mute).add(how.work || how.from || 'to its end'); }
    return { on: [...on], no: [...no_], mute: [...mute], early: [...early] }; };
  /** a handler: its tree, or the call that makes or wraps it. What gives back a function has made the handler */
  const settle = (list, deep = 0) => list.flatMap((x) => (x.v.k === 'C' && !x.s.ans && deep < 3 ? settle(into(x.v, [U, RES, U], x.s), deep + 1) : [x]));
  const handle = (e, f) => { const to = e.type === 'Identifier' || e.type === 'MemberExpression' ? meant(f, e) : null; if (!to) return ev(e, st0(), { f, fn: null, top: true }).flatMap(({ v, s }) => (v.k === 'C' ? settle(into(v, [U, RES, U], s)) : [])); const r = into(to, [U, RES, U], st0()); return r.length && r.every((x) => x.v.k === 'C') ? settle(into(to, [], st0())) : r; };
  const all = (fn) => { const out = {}; for (const w of CALLERS) { who = w; const r = fn(); out[w] = { ways: r.on, no: r.no, mute: r.mute || [], early: r.early || [] }; } const told = out.person.ways.length > 0; for (const w of CALLERS) { const o = out[w]; if (!told) o.ways = [...o.ways, ...o.mute]; o.on = o.ways.length > 0; }   // `const host = hostOf(req, res); if (!host) return;`: that way out has been answered in there, as long as some other way answers the person
     for (const w of CALLERS) { out[w].no = out[w].no.filter((x) => !out.person.no.includes(x)); out[w].early = out[w].early.filter(([x]) => out[w].no.includes(x)).map(([, at]) => at); } return out; };   // what stops the person too is not about who asks
  return {
    /** the handlers of one door, each in its turn: what stands in front of the last one may end it there. `no`: where this caller is refused and the person is not */
    door: (exprs, f, method = null) => all(() => { verb = method; let on = ['nothing to walk'], off = [], mute = [], early = []; for (const e of exprs) { const list = handle(e, f); if (!list.length) continue; const r = ends(list, true); off = [...off, ...r.no]; on = r.on; mute = r.mute; early = [...early, ...r.early]; if (!on.length && !mute.length) break; } return { on, no: off, mute, early }; }),
    /** …and of a message: the statements of its case */
    message: (nodes, f) => all(() => { verb = null; const on = [], off = []; for (const n of nodes) { const r = run(n.type === 'SwitchCase' ? n.consequent : [n], [st0()], { f, fn: null, in: n }), leave = (s, v = L(undefined), at = null) => ({ v, s, how: { asked: s.asked, did: s.did, from: at, still: !s.stir } }), e = ends([...r.done.map((d) => leave(d.s, d.v, d.at)), ...[...r.live, ...r.out].map((s) => leave(s))]); on.push(...e.on); off.push(...e.no); } return { on, no: off }; }),
  };
}
/** …as one word: whom the door lets by on every way, and the stricter word that stands on some ways only */
export function levelOf(got) {
  if (!got.person.on) return { level: null, part: null, got };   // nobody gets on there, the person neither (an address that is retired): nothing is told of who may
  const word = (by) => (by('agent') ? null : by('script') ? (by('other') ? 'no-token' : 'look') : 'page'), level = word((w) => got[w].on), part = word((w) => !got[w].no.length);
  return { level, part: part && part !== level ? part : null, got };
}
