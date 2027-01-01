// scripts/module-counts.mjs — WHAT A FILE OF THE HUB HOLDS OF FIVE KINDS, read from the syntax; a word in a comment or inside a string is none.
// scripts/module-loads.mjs judges them (test-architecture §117): a file may hold what its module's table says, or fewer.
//
//   starts   a program started by the file itself: a call of child_process (spawn, exec, execFile, fork and their *Sync) or of node-pty's spawn, and each
//            place where one of them is handed on as a value (a parameter's default, promisify(execFile))
//   local    «is it this machine?»: something compared with 'local'; a question by name (isLocal…, isRemote, onOtherMachine, onAnotherMachine); or a
//            machine asked whether it is there at all, hostId or something's .host: !s.host · if (hostId) · s.host ? a : b · s.host && … · hostId == null.
//            No machine named means this one. Only handed on (...(s.host ? { host: s.host } : {})), or put into words for a person (s.host ? ` on ${s.host}` : ''), is no question;
//            nor is the host of an address (url.host)
//   line     «which kind of line is it?»: a transport, road, link or via compared with 'dial' or 'ssh', a kind with 'dial', a transport's kind with any word
//            but 'local'
//            Where it truly has to be asked, the line says why, at its end or in the comment right over it: // local because <a sentence>. Such a one
//            is not counted but told (asked), and each release says how many there are
//            These three for every module: the person's word of 2027-01-01, the hub has no «if it is this machine». A new one is a step back
//   there    «is that part there?»: typeof x === 'function', or !==, either way round
//   hushed   an error that nobody hears of and no comment says why: catch { } with nothing in it, .catch(() => { }) that does nothing or hands back a constant
//            These two for a module that has its door (a line «door: …» in its table); elsewhere they are only told: node scripts/module-loads.mjs --counts
import { createRequire } from 'node:module';

const acorn = createRequire(import.meta.url)('acorn');
const OPTS = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true };
export const EVERYWHERE = Object.freeze(['starts', 'local', 'line']), BEHIND_A_DOOR = Object.freeze(['there', 'hushed']);
const RUNS = /^(?:spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)$/, ASKS = /^(?:isLocal\w*|isRemote|on(?:An)?[oO]therMachine)$/, ADDRESS = /^(?:headers|url|u|location|loc|parsed|opts|o|options|cfg|config|req|target|addr|uri|window)$/i, LINE = /^(?:transport|road|link|via)$/i;

const BECAUSE = /\blocal because (\S[\s\S]{19,})/;
/** The questions whose line says why, apart from the others: by the comments of a text [[start, end] …] and the offsets of its questions. */
function saidWhy(text, comments, local) {
  const line = (at) => text.lastIndexOf('\n', at - 1) + 1, next = (at) => { const e = text.indexOf('\n', at); return e < 0 ? text.length + 1 : e + 1; }, why = new Map();   // the start of a line → why
  comments.forEach(([a, e], i) => {
    const m = BECAUSE.exec(text.slice(a, e)); if (!m) return;
    const words = m[1].replace(/\s*\*\/$/, '').replace(/\s+/g, ' '); why.set(line(e), words); if (text.slice(line(a), a).trim() || text.slice(e, next(e)).trim()) return;   // beside code: of that line alone
    let to = next(e); for (let k = i + 1; comments[k] && !text.slice(to, comments[k][0]).trim() && comments[k][0] >= to && !text.slice(comments[k][1], next(comments[k][1])).trim(); k++) to = next(comments[k][1]);   // the rest of the same comment
    why.set(to, words);
  });
  return { local: local.filter((at) => !why.has(line(at))), asked: local.filter((at) => why.has(line(at))).map((at) => [at, why.get(line(at))]) };
}

/** text → { starts: [offset …], local: […], line: […], there: […], hushed: […], asked: [[offset, why] …] }; `guards`: the last two as well (a whole parse of the file) */
export function countsOf(text, { guards = false } = {}) {
  const out = { starts: [], local: [], line: [], there: [], hushed: [], asked: [] }, comments = [];
  if (/['"](?:local|dial|ssh)['"]|`local`|isLocal|isRemote|therMachine|\bhostId\b|\.host\b|ransport\??\.kind/.test(text)) {
    const same = (t) => !!t && /^[!=]==?$/.test(String(t.value)) && t.type.label !== 'string', name = (t) => (t && t.type.label === 'name' ? t.value : null), quoted = (t) => (t && t.type.label === 'string' ? t.value : null);
    const T = [...acorn.tokenizer(text, { ...OPTS, sourceType: 'module', onComment: (block, t, a, e) => comments.push([a, e]) })], dot = (t) => !!t && (t.type.label === '.' || t.type.label === '?.'), is = (t, l) => !!t && t.type.label === l;
    const word = (t) => (!t || t.type.label === 'string' ? null : String(t.value ?? t.type.label)), not = (t) => is(t, '!/~') && t.value === '!', both = (t) => !!t && /^(?:&&|\|\|)$/.test(word(t)), none = (t) => !!t && (/^(?:null|undefined)$/.test(word(t) || '') || quoted(t) === '');
    const open = [];   // the brackets we stand in: is it the question of an if or a while?
    for (let i = 0; i < T.length; i++) {
      const d = T[i], c = T[i - 1], b = T[i - 2];
      if (is(d, '(') || is(d, '[') || is(d, '{') || is(d, '${')) open.push(is(d, '(') && /^(?:if|while)$/.test(word(c) || '')); else if (is(d, ')') || is(d, ']') || is(d, '}')) open.pop();
      if (quoted(d) === 'local' && (same(c) || word(c) === 'case' || (is(T[i + 1], ']') || is(T[i + 1], ',')) && (() => { let k = i; while (T[k] && !is(T[k], ']') && k < i + 12) k++; return is(T[k], ']') && dot(T[k + 1]) && name(T[k + 2]) === 'includes'; })())) out.local.push(d.start);
      else if (same(d) && quoted(c) === 'local') out.local.push(c.start); else if (is(d, 'template') && d.value === 'local' && same(b)) out.local.push(d.start);
      if (same(c) && ((/^(?:dial|ssh)$/.test(quoted(d) || '') && LINE.test(name(b) || '')) || (quoted(d) === 'dial' && name(b) === 'kind'))) out.line.push(d.start);
      if (same(d) && /^(?:dial|ssh)$/.test(quoted(c) || '')) { let k = i + 1; while (dot(T[k + 1])) k += 2; if (LINE.test(name(T[k]) || '') || (quoted(c) === 'dial' && name(T[k]) === 'kind')) out.line.push(c.start); }   // 'dial' === s.transport
      if (name(d) === 'kind' && dot(c) && /^_?transport$/i.test(name(b) || '') && same(T[i + 1]) && quoted(T[i + 2]) !== null && !/^(?:local|dial)$/.test(quoted(T[i + 2]))) out.line.push(d.start);
      if (is(d, '(') && ASKS.test(name(c) || '') && name(b) !== 'function' && !is(b, 'function')) out.local.push(c.start);
      if (name(d) === 'hostId' || (name(d) === 'host' && dot(c) && !ADDRESS.test(name(b) || ''))) {   // the whole of it: hostId, s.hostId, a.b?.host
        let k = i; while (dot(T[k - 1]) && T[k - 2]) k -= 2;
        const at = T[k - 1], next = T[i + 1], after = T[i + 2]; if (dot(next) || is(next, '(') || is(next, '=') || is(next, ':') || is(next, '[')) continue;
        const handedOn = is(next, '?') && (is(after, '`') || (is(after, '{') && is(at, '(') && is(T[k - 2], '...')));   // a field handed on, or words for a person (s.host ? ` on ${s.host}` : '')
        if (not(at) || (is(next, '?') && !handedOn) || word(next) === '&&' || (same(next) && none(after)) || (same(at) && none(T[k - 2])) || (open[open.length - 1] && (is(at, '(') || both(at)) && (is(next, ')') || both(next)))) out.local.push(d.start);
      }
    }
  }
  if (out.local.length && BECAUSE.test(text)) Object.assign(out, saidWhy(text, comments, out.local));
  const runs = /\bchild_process\b|\bnode-pty\b/.test(text); if (!runs && !guards) return out;
  let ast = null; for (const sourceType of ['module', 'script']) { try { ast = acorn.parse(text, { ...OPTS, sourceType }); break; } catch (e) { if (sourceType === 'script') throw e; } }
  const all = []; { const todo = [ast]; while (todo.length) { const n = todo.pop(); all.push(n); for (const k in n) { const v = n[k]; if (k === 'type' || !v || typeof v !== 'object') continue; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') todo.push(x); } else if (typeof v.type === 'string') todo.push(v); } } }
  if (runs) {
    const from = (n) => { const q = n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments[0] ? String(n.arguments[0].value) : n && n.type === 'ImportDeclaration' ? String(n.source.value) : ''; return /^(?:node:)?child_process$/.test(q) || q === 'node-pty'; };
    const whole = new Set(), single = new Set();   // names that stand for the module, names that stand for one of its calls
    for (const n of all) {
      if (n.type === 'VariableDeclarator' && from(n.init)) { if (n.id.type === 'Identifier') whole.add(n.id.name); else if (n.id.type === 'ObjectPattern') for (const p of n.id.properties) if (p.key && RUNS.test(p.key.name)) single.add((p.value.left || p.value).name); }
      if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'MemberExpression' && from(n.init.object) && RUNS.test(n.init.property.name) && n.id.type === 'Identifier') single.add(n.id.name);
      if (n.type === 'ImportDeclaration' && from(n)) for (const s of n.specifiers) { if (s.type !== 'ImportSpecifier') whole.add(s.local.name); else if (RUNS.test(s.imported.name)) single.add(s.local.name); }
    }
    const taken = new Set(), names = new Set(), inPattern = new Set(all.filter((n) => n.type === 'ObjectPattern').flatMap((n) => n.properties));   // taken: «const run = cp.execFile» only names it; names: what is a name of something else
    for (const n of all) {
      if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'MemberExpression' && n.id.type === 'Identifier' && single.has(n.id.name)) { taken.add(n.init); names.add(n.id); }
      if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern' && from(n.init)) for (const p of n.id.properties) { names.add(p.key); names.add(p.value); if (p.value && p.value.left) names.add(p.value.left); }
      if (n.type === 'ImportSpecifier') { names.add(n.local); names.add(n.imported); } if (n.type === 'MemberExpression' && !n.computed) names.add(n.property);
      if (/Function/.test(n.type)) for (const p of n.params) names.add(p); if (n.type === 'AssignmentPattern') names.add(n.left);
      if (n.type === 'Property' && !n.computed) { if (!n.shorthand || inPattern.has(n)) names.add(n.key); if (inPattern.has(n)) names.add(n.value); }
    }
    for (const n of all) {
      if (n.type === 'Identifier' ? single.has(n.name) && !names.has(n) : n.type === 'MemberExpression' && !taken.has(n) && RUNS.test(n.computed ? String(n.property.value) : n.property.name) && (from(n.object) || (n.object.type === 'Identifier' && whole.has(n.object.name)))) out.starts.push(n.start);
    }
    out.starts = [...new Set(out.starts)].sort((x, y) => x - y);   // { spawn }: its key and its value are one word
  }
  if (guards) {
    const ty = (n) => n.type === 'UnaryExpression' && n.operator === 'typeof', fn = (n) => n.type === 'Literal' && n.value === 'function', said = (n) => /\/\/|\/\*/.test(text.slice(n.start, n.end));
    const nothing = (f) => !!f && /Function/.test(f.type) && (f.body.type === 'BlockStatement' ? f.body.body.length === 0 || (f.body.body.length === 1 && f.body.body[0].type === 'ReturnStatement' && (!f.body.body[0].argument || f.body.body[0].argument.type === 'Literal'))
      : f.body.type === 'Literal' || (f.body.type === 'Identifier' && f.body.name === 'undefined') || (f.body.type === 'UnaryExpression' && f.body.operator === 'void'));
    for (const n of all) {
      if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator) && ((ty(n.left) && fn(n.right)) || (ty(n.right) && fn(n.left)))) out.there.push(n.start);
      else if (n.type === 'CatchClause' && n.body.body.length === 0) { if (!said(n.body)) out.hushed.push(n.start); }
      else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'catch' && n.arguments.length === 1 && nothing(n.arguments[0]) && !said(n.arguments[0])) out.hushed.push(n.start);
    }
  }
  return out;
}
