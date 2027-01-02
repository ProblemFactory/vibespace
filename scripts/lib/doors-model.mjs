// THE DOORS, READ OUT OF THE CODE (the register of doors, scripts/doors/; its check scripts/test-doors.mjs). PURE over
// { files, read }: no disk, no clock, nothing of the hub is loaded.
//   doorsIn(model)   every door the hub's files register: each address (method + path; a list, a loop over one and a path kept in a constant are read out, and
//                    `app.route(path)`), what is mounted on a path (`USE /dav`), each road of a socket (`UPGRADE /ws`), and each message of a page's socket
//                    (`ws:<type>`, a case of src/ws-handler.js's switch; `live:<type>`, one of the live browser view) → { doors, unread }.
//                    `unread` = a registration that cannot be read, by name: a path made at run time, the app under a name this tool does not know, a method taken off it,
//                    something mounted that MOUNTS does not name, a message whose type is taken in another way. Each is red until it is written out or named here
//   askerOf(model)   → checksOf(door): whom the code lets by → { level, by: [names], part, unsure: [names] }
// WHAT COUNTS AS A CHECK: a question from QUESTIONS whose answer stops a caller ON EVERY WAY through the handler. `level` is the walk's (scripts/lib/doors-caller.mjs): each
// of four callers is taken through it, both ways wherever a test is not known. `by` are the questions as they are read where they stand: in the test of an `if` that
// returns, in a name such an `if` reads, in a wrapper round the handler. One that is asked and only noted (who pressed, for the record) is none; one that stands beside
// another condition (`if (!v.ok && body.x) return`) holds for some requests only: `part`.
// WHAT IT CANNOT READ IS SAID, never guessed: a function that is handed the request itself and is not in reach (a parameter, a member of an engine) is named in `unsure`.
// What is done before the question is named too, where it is a statement of its own (`early`). WHAT IT DOES NOT TELL: work before the question whose answer is kept (`const r = make(…)`); what an engine refuses further down, which is handed who pressed (`pressed:`); and of a door that is not the
// page's (an agent's, a machine's) only that a token is read there, not that nobody passes without one: its row says in words what it knows them by.
// NOT IN HERE: what this program listens to beside the hub's app (a forwarded port, a device's tunnel, the meter of METRICS_PORT); and two ways of writing that nobody uses: the
// handlers of an address spread out of a list (`app.post(...both)`), and a server's own `on('request')`.
import { createRequire } from 'node:module';
import path from 'node:path';
import { walkerOf, levelOf } from './doors-caller.mjs';
const acorn = createRequire(import.meta.url)('acorn');

/** how strict a question is, strictest first. The words are the register's `who` of a page's door */
export const LEVELS = Object.freeze(['page', 'look', 'no-token', 'sign-in']);
/** every question «who asks», by the name it is asked by → its level. Read at each one's own definition (2027.1.1) */
export const QUESTIONS = Object.freeze({
  personVerdict: 'page', ownerPageWhy: 'page', pageVerdict: 'page', pressOf: 'page', _personPage: 'page', personOfUpgrade: 'page',
  lookVerdict: 'look',
  isAnyBearer: 'no-token', pressBearer: 'no-token', isAgentBearer: 'no-token',
  requestAuthed: 'sign-in',
});
/** these read the same headers and refuse nobody: they say WHOSE act it is, for a record or another machine */
export const NOTES = Object.freeze(['pressOfReq', 'ofReq', 'attendedOf']);
/** who reads an agent's or a job's own token: the check of a door that is not a page's */
export const TOKEN_READERS = Object.freeze(['agentTokenOf', 'jobByToken', 'sameToken', 'factsForToken', 'sessionCallerOf', 'callerOfToken', 'agentToken']);
/** the name of a check that has none: the token's pattern tested on the spot */
export const BEARER = '/^Bearer/';
/** these ask, and then let by whoever asks for what is not theirs to keep: read by hand → of which requests they hold */
export const SOMETIMES = Object.freeze({
  wakeRefused: 'a save that writes a wake, or a place that holds one',
  refuseSpendRows: 'a row of Settings, Spending',
  damagedReplace: 'a file that could not be read stands there, and would be written over',
  refuseEngineRows: 'a browser engine\'s row, or the address of the exit check',
});
/** a function that reaches a door from elsewhere, by the name it has there → where it stands. It is read there, as any other */
export const HANDED = Object.freeze({
  signalRoute: ['src/server/sysinfo-wiring.js', 'signalRoute'], revealKeyDoor: ['src/routes/account-tails.js', 'revealKeyDoorOf'], agentSession: ['src/agent-routes.js', 'agentSession'],
  agentAuth: ['src/server/mounts-plugins-wiring.js', '.agentAuth'], person: ['src/routes/vault.js', 'person'], modelsMint: ['src/server/cli-models-door.js', 'mint'],
  'gate.reveal': ['src/routes/vault.js', '.reveal'], 'gate.revealRecord': ['src/routes/vault.js', '.revealRecord'], 'gate.confirm': ['src/routes/vault.js', '.confirm'],
});
/** DOORS WHOSE CHECK STANDS APART from where they are sorted, or that have a judge of their own: read by hand → { who (null: the row says in words what it knows them by), also: of some
 *  requests, by: its name, stands: [[file, the words the check stands in]] }. Those words have to be there still, each once */
const HANDLER = 'src/ws-handler.js', LIVE = 'src/server/browser-stream.js', REWIND = 'src/server/rewind-requests.js', PRESSER = 'ws._personPage === true ? byOfWs(ws) : null', MOUNTED = 'src/server/path-mounts.js', PUBLISHED = 'src/server/published-pages.js', SEALED = 'src/server/proxy-pass.js';
const each = (list, of) => Object.fromEntries(list.map((x) => [x, of]));
export const ELSEWHERE = Object.freeze({
  ...each(['UPGRADE /api/vnc', 'UPGRADE /api/desktop/:id/stream'], { who: 'sign-in', by: 'requestAuthed', stands: [['src/server/desktop-stream.js', "if (!auth.requestAuthed(req)) { refuse(socket, 401, 'Unauthorized'); return; }"]] }),
  'UPGRADE /api/browser/stream': { who: 'sign-in', by: 'requestAuthed', stands: [[LIVE, "if (!requestAuthed(req)) { socket.write('HTTP/1.1 401 Unauthorized"]] },
  'USE /svc': { who: null, stands: [[MOUNTED, 'if (!t.rec?.pathPublic && !requestAuthed(req)) return']] }, 'UPGRADE /svc/': { who: null, stands: [[MOUNTED, "if (!t.rec?.pathPublic && !requestAuthed(req)) { socket.write('HTTP/1.1 401"]] },
  'USE /sealed/': { who: null, stands: [[SEALED, 'if (!e) return goneWords(req, res, lang);']] }, 'UPGRADE /sealed/': { who: null, stands: [[SEALED, 'if (!e) return endSocketWith(socket, 410);']] },
  ...each(['UPGRADE /api/device-dial', 'UPGRADE /api/agentd-dial'], { who: null, stands: [['src/server/dial-pairing.js', 'const want = hosts.dialTokenHash(deviceId);']] }),
  ...each(['GET /p/:id', 'GET /p/:id/raw'], { who: null, stands: [[PUBLISHED, 'if (!rec.public && !requestAuthed(req)) {']] }),
  // a message that hands on who pressed, and is refused where nobody of this page did
  'ws:rewind': { who: 'page', stands: [[HANDLER, `shownTo: data.shownTo, by: ${PRESSER}, reqId`], [REWIND, "if (!by || by.kind !== 'human') return no('not-the-person');"]] },
  'ws:rewind-files': { who: 'page', stands: [[HANDLER, `D = require('./server/rewind-files-door.js'), by = ${PRESSER};`], ['src/server/rewind-files-door.js', "if (!by || by.kind !== 'human') return no('not-the-person');"]] },
  'ws:rewind-files-put-back': { who: 'page', stands: [[HANDLER, `const session = activeSessions.get(data.sessionId), by = ${PRESSER};`], ['src/server/rewind-kept-door.js', "if (!by || by.kind !== 'human') return { ok: false, reason: 'not-the-person'"]] },
  'ws:end-left-behind': { who: 'page', stands: [[HANDLER, `endLeft(session, { by: ${PRESSER}`], ['src/server/left-behind-door.js', "if (!by || by.kind !== 'human') return { ok: false, reason: 'not-the-person' };"]] },
  ...each(['ws:undelivered-dismiss', 'ws:undelivered-resend'], { who: 'page', stands: [[HANDLER, `D = require('./server/undelivered-door.js'), by = ${PRESSER};`], ['src/server/undelivered-door.js', "if (!by) return refused('human_only');"]] }),
  'ws:interactive-keys': { who: 'page', stands: [['src/server/interactive-door.js', "if (!ws || ws._personPage !== true) return { ok: false, code: 'not-a-person' };"]] },
  'ws:interactive-act': { who: 'page', stands: [['src/server/interactive-hand.js', "if (!ws || ws._personPage !== true) return Promise.resolve(no('not-a-person'));"]] },
  'live:handback': { who: 'no-token', stands: [[LIVE, "if (viewer.bearer) { send(viewer.ws, { type: 'refused', code: 'agent_forbidden', error: 'Hand back"]] },
  'live:takeover': { who: 'no-token', stands: [[LIVE, "if (credentialView(viewer)) { send(viewer.ws, { type: 'refused', code: 'agent_forbidden', error: 'taking over"]] },
  'live:dialog-answer': { who: 'no-token', stands: [[LIVE, "if (credentialView(viewer)) return ack({ ok: false, code: 'agent_forbidden', error: 'a dialog is"]] },
  'live:prompt-answer': { who: 'no-token', also: 'page', stands: [[LIVE, "if (credentialView(viewer)) return ack({ ok: false, code: 'agent_forbidden', error: 'a sign-in is"], [LIVE, 'if (isHuman(relay) && !(viewer.page && pageVerdict(viewer.page.headers,']] },
  ...each(['mouse', 'keyboard', 'touch', 'text'].map((x) => `live:input_${x}`), { who: 'no-token', stands: [[LIVE, "if (credentialView(viewer)) { const w = 'input is the user"]] }),
});
/** a judge that a helper takes as a parameter, by what it is where nobody hands another: `file#name` → its question */
export const BY_DEFAULT = Object.freeze({ 'src/server/page-end.js#verdict': 'personVerdict', 'src/server/cli-models-door.js#verdict': 'personVerdict' });
/** these are handed a request and do not ask who it is: read by hand, `file#name` */
export const ASKS_NOTHING = Object.freeze([
  'src/routes/vault.js#who', 'src/routes/vault.js#take', 'src/routes/automation.js#who',   // the sign-in's own number, for the record · a field taken off the body
  'src/agent-routes.js#standing().heard', 'src/agent-routes.js#standing().answers', "src/routes/sign-in-notice.js#require('../server/window-standing.js').current().heard",   // which conversation a window holds by now: behind the token's check
  'src/auth.js#this._grantSession', 'src/auth.js#Auth.cookieToken', 'src/auth.js#this.cookieToken', 'src/auth.js#this._loginsIn', 'src/auth.js#this.nameFor', 'src/auth.js#this.loginLine', 'src/auth.js#this.openAt', 'src/routes/persistence.js#auth.nameFor', 'src/routes/persistence.js#auth.loginLine', 'src/auth.js#this._turnOffNo', 'src/routes/editor.js#app.locals.strangerName', 'src/server/csp-reports.js#asked',   // the gate's own parts: which login a browser sent, the name and the line of the one it is given, and the address it came by · a browser's report is refused by the name this VibeSpace was asked by, never by who asks
  'ownRoad()', 'server.js#auth.holdSocket', 'server.js#wss.handleUpgrade', 'server.js#wss.emit',   // which road a proxied address takes: the gate asked before it · a socket kept under its sign-in, and handed to the package
  'src/routes/persistence.js#fn.call', 'src/server/exit-routes.js#m.look', 'src/routes/files.js#resumeStore.piece', 'src/routes/feedback.js#forwardJson', 'src/routes/webhook.js#rawParser', 'src/routes/webhook.js#pairParser',   // wrappers and body readers
  'src/routes/provider-models.js#homes.handles', 'src/routes/provider-models.js#homes.hostReady', 'src/routes/user-todos-reply.js#userTodos.readNotices', 'this.ok', 'this.logs', 'src/routes/desktop-apps.js#handler', 'json',
]);
/** what an answer that refuses may carry all the same: nobody is told by it what the page's own status line does not say. Is the vault set up, is it open (src/routes/vault.js) */
export const KNOWN_TO_ALL = Object.freeze(['vault.facts()']);
/** what may stand before the question: it changes nothing. A body's secrets taken out of it (src/routes/vault.js) · which machine is meant (src/routes/channels.js) · the settings, or a store, read (src/routes/persistence.js) */
export const BEFORE = Object.freeze(['take', 'forHost', 'readSettings', 'heldSections']);
const METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'all']);
const RECEIVER = /^(?:app|router|r|a|api)$/;

export function parse(src) {
  for (const sourceType of ['script', 'module']) { try { return acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { } }
  return null;
}
const isNode = (v) => !!v && typeof v.type === 'string';
const KIDS = Symbol('what stands below a node, found once');
const kids = (n) => { if (n[KIDS]) return n[KIDS]; const out = n[KIDS] = []; for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (isNode(x)) out.push(x); } else if (isNode(v)) out.push(v); } return out; };
/** every node below `n`, its ancestors with it; `into(node)` false = not below that one */
export function walk(n, fn, into = () => true, up = []) { fn(n, up); if (!into(n)) return; up.push(n); for (const c of kids(n)) walk(c, fn, into, up); up.pop(); }
const isFn = (n) => !!n && /Function/.test(n.type);

// ── one file ──
const HOLE = '\u0001';
function textOf(n, env) {
  if (!n) return null;
  if (n.type === 'Literal') return typeof n.value === 'string' ? n.value : n.regex ? `/${n.regex.pattern}/` : null;
  if (n.type === 'TemplateLiteral') return n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? textOf(n.expressions[i], env) ?? HOLE : '')).join('');
  if (n.type === 'BinaryExpression' && n.operator === '+') return (textOf(n.left, env) ?? HOLE) + (textOf(n.right, env) ?? HOLE);
  if (n.type === 'Identifier') return env.has(n.name) ? env.get(n.name) : null;
  if (n.type === 'ConditionalExpression') return null;
  return null;
}
/** a file as the model reads it: its tree, its functions by name, what it takes from other files */
function fileOf(rel, src) {
  const ast = parse(src); if (!ast) return { rel, src, ast: null };
  const env = new Map(), lists = new Map(), tables = new Map(), fns = new Map(), takes = new Map(), lost = new Set();
  const put = (name, node, up) => { const home = [...up].reverse().find((u) => isFn(u) && u !== node) || ast; if (!fns.has(name)) fns.set(name, []); fns.get(name).push({ node, from: home.start, to: home.end }); };
  const from = (init) => { let x = init, member = null; if (x && x.type === 'MemberExpression' && !x.computed) { member = x.property.name; x = x.object; } return x && x.type === 'CallExpression' && x.callee.type === 'Identifier' && x.callee.name === 'require' && x.arguments[0] && typeof x.arguments[0].value === 'string' && /^\./.test(x.arguments[0].value) ? { at: x.arguments[0].value, member } : null; };
  walk(ast, (n, up) => {
    if (n.type === 'FunctionDeclaration' && n.id) put(n.id.name, n, up);
    if (n.type === 'Property' && !n.computed && n.key.type === 'Identifier' && isFn(n.value)) put(`.${n.key.name}`, n.value, []);
    if (n.type !== 'VariableDeclarator' || !n.init) return;
    const r = from(n.init);
    if (n.id.type === 'Identifier') {
      const name = n.id.name, t = textOf(n.init, env);
      if (isFn(n.init)) put(name, n.init, up);
      else if (r) takes.set(name, r);
      if (typeof t === 'string' && t.startsWith('/')) { if (env.has(name) && env.get(name) !== t) { env.delete(name); lost.add(name); } else if (!lost.has(name)) env.set(name, t); }
      const arr = n.init.type === 'CallExpression' && n.init.arguments[0] && /freeze$/.test(src.slice(n.init.callee.start, n.init.callee.end)) ? n.init.arguments[0] : n.init;
      if (arr.type === 'ArrayExpression') lists.set(name, arr);
      if (arr.type === 'ObjectExpression' && arr.properties.length) { const nums = arr.properties.map((p) => (p.type === 'Property' && p.value.type === 'Literal' ? p.value.value : null)); tables.set(name, tables.has(name) || !nums.every((x) => typeof x === 'number') ? null : nums); }   // `const STATUS = { held: 503, … }`: what an answer's status can be
    } else if (n.id.type === 'ObjectPattern' && r && !r.member) for (const p of n.id.properties) if (p.type === 'Property' && p.key.type === 'Identifier' && p.value.type === 'Identifier') takes.set(p.value.name, { at: r.at, member: p.key.name });
  });
  return { rel, src, ast, env, lists, tables, fns, takes };
}
const lineOf = (src, i) => { let n = 1; for (let j = src.indexOf('\n'); j !== -1 && j < i; j = src.indexOf('\n', j + 1)) n++; return n; };

const PARSED = new Map(), DOORS = new WeakMap();   // a text is parsed once, and its doors are read once: a copy of the tree with one file in other words costs that file
/** the model over a tree: files are parsed once, and only where they register something or are asked for by one that does */
export function modelOf(files, read) {
  const have = new Set(files), held = new Map();
  const file = (rel) => { if (!have.has(rel)) return null; if (!held.has(rel)) { const src = read(rel), was = (PARSED.get(rel) || []).find((f) => f.src === src), f = was || fileOf(rel, src); if (!was) PARSED.set(rel, [...(PARSED.get(rel) || []), f]); held.set(rel, f); } return held.get(rel); };
  const resolve = (rel, at) => { const p = path.posix.normalize(path.posix.join(path.posix.dirname(rel), at)); return have.has(p) ? p : have.has(`${p}.js`) ? `${p}.js` : have.has(`${p}/index.js`) ? `${p}/index.js` : null; };
  return { files, file, resolve, read };
}

// ── the doors ──
const REGISTERS = /\b(?:app|router)\s*(?:\[|\.\s*(?:get|post|put|patch|delete|all|use|route)\b)|=\s*(?:app|router)\b|\.\s*(?:post|put|patch)\s*\(\s*[A-Za-z_$]|\.\s*(?:get|post|put|patch|delete|all)\s*\(\s*\[?\s*['"`]\//;
const SAID = new Map(), registers = (rel, src) => { const was = SAID.get(rel); if (was && was.src === src) return was.yes; const yes = REGISTERS.test(src); if (!was) SAID.set(rel, { src, yes }); return yes; };
export function doorsIn(model) {
  const doors = [], unread = [];
  for (const rel of model.files) {
    if (!registers(rel, model.read(rel))) continue;
    const f = model.file(rel); if (!f.ast) { unread.push({ key: `${rel} (no parse)`, file: rel }); continue; }
    if (!DOORS.has(f)) DOORS.set(f, doorsOfFile(f, rel)); doors.push(...DOORS.get(f).doors); unread.push(...DOORS.get(f).unread);
  }
  const said = messagesIn(model), up = upgradesIn(model); doors.push(...said.doors, ...up.doors); unread.push(...said.unread, ...up.unread);
  return { doors, unread };
}
function doorsOfFile(f, rel) {
  const doors = [], unread = [], text = (n, most = 80) => f.src.slice(n.start, n.end).replace(/\s+/g, ' ').slice(0, most), lost = (n, what) => unread.push({ key: `${rel} ${what}`, file: rel });
  const also = new Set(); walk(f.ast, (n) => { const [to, of] = n.type === 'VariableDeclarator' ? [n.id, n.init] : n.type === 'AssignmentExpression' ? [n.left, n.right] : []; if (of && of.type === 'Identifier' && (/^(?:app|router)$/.test(of.name) || also.has(of.name)) && to.type === 'Identifier') also.add(to.name); });   // `const web = app;`: the same one by another name
    walk(f.ast, (n, up) => {
      const over = up[up.length - 1];
      if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && (/^(?:app|router)$/.test(n.object.name) || also.has(n.object.name)) && (METHODS.has(n.property.name) || n.property.name === 'use') && !(over.type === 'CallExpression' && over.callee === n) && !(over.type === 'UnaryExpression' && over.operator === 'typeof')) lost(n, `${text(over)}: «${text(n)}» is handed on`);
      if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || !n.arguments.length) return;
      const recv = f.src.slice(n.callee.object.start, n.callee.object.end), computed = n.callee.computed, m = computed ? null : n.callee.property.name, first = n.arguments[0];
      const ours = RECEIVER.test(recv) || /router|app/i.test(recv) || also.has(recv);
      if (m === 'use') { if (ours) mount(f, rel, n, doors, lost, text); return; }
      // `app.route('/x').get(one).post(two)`: its path stands in front, once for all of them
      if (!computed && METHODS.has(m)) { let o = n.callee.object; while (o.type === 'CallExpression' && o.callee.type === 'MemberExpression' && METHODS.has(o.callee.property.name)) o = o.callee.object; if (o.type === 'CallExpression' && o.callee.type === 'MemberExpression' && o.callee.property.name === 'route' && o.arguments.length === 1) { const p = textOf(o.arguments[0], f.env); if (p && p.startsWith('/') && !p.includes(HOLE)) doors.push({ ...row(f, rel, n, m, p), args: n.arguments }); else lost(n, `${text(o)}.${m}(…)`); return; } }
      if (computed ? !(/^(?:app|router)$/.test(recv) || also.has(recv)) : !METHODS.has(m)) return;
      if (n.arguments.length < 2) return;
      let paths = first.type === 'ArrayExpression' ? first.elements.map((e) => textOf(e, f.env)) : [textOf(first, f.env)], methods = [m];
      if (computed) { const t = textOf(n.callee.property, new Map()); methods = t ? [t] : []; }
      // a loop over a list: `for (const p of ['/a', '/b']) app.get(p, …)`, `for (const [m, p] of […])`, `LIST.forEach((p) => …)`
      for (const x of up) {
        const list = x.type === 'ForOfStatement' ? x.right : x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && x.callee.property.name === 'forEach' ? x.callee.object : null; if (!list) continue;
        const arr = list.type === 'ArrayExpression' ? list : list.type === 'Identifier' ? f.lists.get(list.name) : null; if (!arr) continue;
        const pat = x.type === 'ForOfStatement' ? (x.left.type === 'VariableDeclaration' ? x.left.declarations[0].id : x.left) : x.arguments[0] && x.arguments[0].params && x.arguments[0].params[0]; if (!pat) continue;
        const turns = arr.elements.map((e) => { const env = new Map(f.env); if (pat.type === 'Identifier') { const t = textOf(e, f.env); if (t !== null) env.set(pat.name, t); } else if (pat.type === 'ArrayPattern' && e && e.type === 'ArrayExpression') pat.elements.forEach((p, i) => { const t = p && p.type === 'Identifier' ? textOf(e.elements[i], f.env) : null; if (t !== null && t !== undefined) env.set(p.name, t); }); else if (pat.type === 'ObjectPattern' && e && e.type === 'ObjectExpression') for (const p of pat.properties) { const q = e.properties.find((y) => y.key && y.key.name === p.key.name), t = q ? textOf(q.value, f.env) : null; if (t !== null) env.set(p.value.name, t); } return env; });
        const got = turns.map((env) => ({ p: first.type === 'ArrayExpression' ? null : textOf(first, env), m: computed ? textOf(n.callee.property, env) : m })).filter((y) => y.p !== null);
        if (got.length && (paths.some((p) => p === null || p.includes(HOLE)) || !methods.length)) { for (const y of got) doors.push(row(f, rel, n, y.m, y.p)); return; }
      }
      const routeish = paths.some((p) => typeof p === 'string' && (p.startsWith('/') || p.startsWith(HOLE)));
      if (!routeish) { if (/^(?:app|router)$/.test(recv) && !(m === 'get' && n.arguments.length < 2)) unread.push({ key: `${rel} ${recv}.${m || '[…]'}(${f.src.slice(first.start, first.end).replace(/\s+/g, ' ').slice(0, 80)})`, file: rel }); return; }
      if (!ours) { const last = n.arguments[n.arguments.length - 1]; if (isFn(last) || ['Identifier', 'CallExpression', 'MemberExpression'].includes(last.type)) lost(n, `${recv.slice(0, 40)}.${m}(${text(first)}): is «${recv.slice(0, 40)}» the app?`); return; }
      if (paths.some((p) => p === null || p.includes(HOLE)) || !methods.length) { unread.push({ key: `${rel} ${recv}.${m || '[…]'}(${f.src.slice(first.start, first.end).replace(/\s+/g, ' ').slice(0, 80)})`, file: rel }); return; }
      for (const mm of methods) for (const p of paths) doors.push(row(f, rel, n, mm, p));
    });
  return { doors, unread };
}
/** WHAT IS MOUNTED (`app.use(…)`), by hand: `file#its words` → a router, whose own doors are read in its file; a step that passes the request on; or a
 *  door, where a path stands in front. A function that is written out on the spot says it by itself: it calls `next`, or it answers */
export const MOUNTS = Object.freeze({
  'src/server/mounts-plugins-wiring.js#browserRouter': 'router', 'src/server/mounts-plugins-wiring.js#traceRouter': 'router', "src/server/mounts-plugins-wiring.js#require('../routes/voice.js').create()": 'router',
  'src/server/apps-wiring.js#routes.router': 'router', 'src/server/opencode-access.js#router': 'router', 'src/server/pod-update-engine.js#router': 'router', 'src/server/window-live-wiring.js#router': 'router', 'src/server/window-live-wiring.js#wt.router': 'router',
  'src/server/integrations-wiring.js#integrationsRoutes.router': 'router', 'src/server/channels-wiring.js#webhookRoutes.router': 'router', 'src/server/channels-wiring.js#channelsRoutes.router': 'router',
  'server.js#persistenceRouter': 'router', 'server.js#sessionsRouter': 'router', "server.js#require('./src/routes/peer-link.js').create().router": 'router',
  'server.js#compression()': 'step', 'server.js#auth.middleware()': 'step', "server.js#require('./src/server/static-public.js').create()": 'step',   // the gate itself (src/door.js) · the files of the page
  "server.js#require('./src/server/data-drive.js').actWord": 'step', "server.js#require('./src/server/data-drive.js').pageGuard": 'step', "server.js#require('./src/server/grants-store.js').answerAfterLanding": 'step', "server.js#require('./src/server/who-acts.js').middleware": 'step', 'server.js#fileRoutes.useNotice()': 'step',
  "server.js#require('./src/write-origin.js').proxyArrivalDoor()": 'step', "server.js#require('./src/server/tailnet-door.js').embedded()": 'step', 'server.js#proxyPass.failure': 'step',   // a proxied site: what goes in front of its own road, the package behind it, and the words of a failure
  'server.js#proxyPass.ownRoad()': 'door', 'server.js#proxyPass.door': 'door', 'server.js#pathMounts.handler': 'door',
  'src/routes/browser.js#agentBelt': 'step', 'src/routes/persistence.js#layoutSyncBody': 'step', 'src/routes/persistence.js#userStateBody()': 'step',
});
const words = (e, f) => (e.type === 'CallExpression' && !(e.callee.type === 'Identifier' && e.callee.name === 'require') ? `${words(e.callee, f)}()` : e.type === 'MemberExpression' && !e.computed ? `${words(e.object, f)}.${e.property.name}` : f.src.slice(e.start, e.end).replace(/\s+/g, ' ').slice(0, 120));   // what stands in its brackets is left out
function mount(f, rel, n, doors, lost, text) {
  const t = (e) => textOf(e, f.env), first = n.arguments[0], paths = first.type === 'ArrayExpression' ? first.elements.map(t) : typeof t(first) === 'string' ? [t(first)] : null, steps = paths ? n.arguments.slice(1) : n.arguments;
  for (const h of steps) {
    const made = words(h, f), own = isFn(h) ? h : null;
    let is = Object.hasOwn(MOUNTS, `${rel}#${made}`) ? MOUNTS[`${rel}#${made}`] : null;
    if (own) { is = 'door'; walk(own.body, (x) => { if (x.type === 'CallExpression' && (x.callee.name === 'next' || x.arguments.some((a) => a.type === 'Identifier' && a.name === 'next'))) is = 'step'; }); }
    if (own && is === 'step') doors.push({ ...row(f, rel, n, 'use', paths ? paths.join(' ') : 'every address'), args: [h], step: true }); if (is === 'router' || is === 'step') continue;
    if (is !== 'door' || !paths || paths.some((p) => !p || p.includes(HOLE))) { lost(n, `use(${made}): is it a router, a step that passes the request on, or a door? MOUNTS in scripts/lib/doors-model.mjs`); continue; }
    for (const p of paths) doors.push({ ...row(f, rel, n, 'use', p), args: [h] });
  }
}
/** THE ROADS OF A SOCKET, where the server hands out each upgrade by its path (server.js), and the sockets' own servers: a new one of either is red until it is named here */
export const UPGRADES = Object.freeze({ 'desktopStream.upgradeId(pathname)': ['/api/vnc', '/api/desktop/:id/stream'], 'auth.upgradeHeld(pathname)': [] });
export const SOCKET_SERVERS = Object.freeze({ 'server.js': 2, 'src/server/desktop-stream.js': 1, 'src/server/browser-stream.js': 1, 'src/server/cdp-mediator.js': 1 });   // the page's and a device's dial-in · a desktop's picture · the live browser · an agent's program on this machine
const SERVERS = new Map(), ROADS = new WeakMap();
function upgradesIn(model) {
  const doors = [], unread = [], f = model.file('server.js'); let road = null;
  for (const rel of model.files) { const src = model.read(rel), had = SERVERS.get(rel), n = had && had.src === src ? had.n : src.split('new WebSocketServer(').length - 1; if (!had || had.src !== src) SERVERS.set(rel, { src, n }); if (n !== (SOCKET_SERVERS[rel] || 0)) unread.push({ key: `${rel}: ${n} servers of sockets, and SOCKET_SERVERS in scripts/lib/doors-model.mjs says ${SOCKET_SERVERS[rel] || 0}`, file: rel }); }
  if (!f || !f.ast) return { doors, unread };
  if (ROADS.has(f)) road = ROADS.get(f); else walk(f.ast, (n) => { if (!road && n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'attachToServers' && n.arguments[0] && n.arguments[0].value === 'upgrade') road = n.arguments[1]; });
  ROADS.set(f, road); if (!road) { unread.push({ key: "server.js: the road of the upgrades (attachToServers('upgrade', …)) is not where it was", file: 'server.js' }); return { doors, unread }; }
  walk(road, (n) => {
    if (n.type !== 'IfStatement') return;
    walk(n.test, (t, up) => {
      if (t.type !== 'Identifier' || t.name !== 'pathname') return; const o = up[up.length - 1], by = up.slice().reverse().find((u) => u.type === 'CallExpression') || o;
      const lit = o.type === 'BinaryExpression' && o.operator === '===' ? o.right.value : o.type === 'MemberExpression' && o.property.name === 'startsWith' ? by.arguments[0].value : null, said = f.src.slice(by.start, by.end), paths = typeof lit === 'string' ? [lit] : Object.hasOwn(UPGRADES, said) ? UPGRADES[said] : null;
      if (!paths) { unread.push({ key: `server.js: the upgrade taken by «${said.slice(0, 80)}»: UPGRADES in scripts/lib/doors-model.mjs`, file: 'server.js' }); return; }
      for (const p of paths) doors.push({ ...row(f, 'server.js', n, 'upgrade', p), kind: 'socket', also: [], node: n.consequent });
    });
  });
  return { doors, unread };
}
/** while the interface answers the sign-in road by itself, the hub holds its addresses with a word that says so */
const STAND_INS = new Set(['src/server/piped-auth.js']);
const row = (f, rel, node, method, p) => ({ ...(STAND_INS.has(rel) ? { stands: true } : {}), at: `${String(method).toUpperCase()} ${p}`, file: rel, line: lineOf(f.src, node.start), node, kind: 'address' });

/** the messages a page may send: where each socket sorts them by their type */
export const SOCKETS = Object.freeze([
  { as: 'ws', file: 'src/ws-handler.js' },   // the main socket: the cases of its switches, and the few that an `if` takes
  { as: 'live', file: 'src/server/browser-stream.js', fn: 'onViewerMessage' }, { as: 'live', file: 'src/browser-stream.js', fn: 'viewerMessageVerdict' },   // a viewer of the live browser
]);
function messagesIn(model) {
  const out = new Map(), unread = [];
  for (const { file: rel, as, fn } of SOCKETS) {
    const f = model.file(rel); if (!f || !f.ast) continue; const root = fn ? (f.fns.get(fn) || [])[0] && f.fns.get(fn)[0].node : f.ast; if (!root) continue;
    const add = (type, node) => { const at = `${as}:${type}`, had = out.get(at); if (had) { if (had.file === rel) had.also.push(node); return; } out.set(at, { at, file: rel, line: lineOf(f.src, node.start), node, kind: 'message', also: [] }); };
    const isType = (x) => !!x && ((x.type === 'MemberExpression' && !x.computed && x.property.name === 'type' && x.object.type === 'Identifier' && (fn ? /^(?:m|msg)$/ : /^data$/).test(x.object.name)) || (!!fn && x.type === 'Identifier' && x.name === 't'));
    // the type taken in another way than these: out of the message by its name, or as the key of a table. What is behind it is not read
    const name = fn ? /^(?:m|msg)$/ : /^data$/, lost = (n) => unread.push({ key: `${rel}: a message's type is read by «${f.src.slice(n.start, n.end).replace(/\s+/g, ' ').slice(0, 80)}»`, file: rel });
    walk(root, (n, up) => {
      if ((n.type === 'VariableDeclarator' || n.type === 'AssignmentExpression')) { const to = n.id || n.left, of = n.init || n.right; if (to.type === 'ObjectPattern' && of && of.type === 'Identifier' && name.test(of.name) && to.properties.some((p) => p.key && p.key.name === 'type')) lost(n); if (to.type === 'Identifier' && of && isType(of) && !(fn && to.name === 't')) lost(n); }
      if (n.type === 'MemberExpression' && n.computed && isType(n.property)) lost(n);
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'get' && isType(n.arguments[0])) lost(n);
      if (n.type === 'SwitchStatement' && isType(n.discriminant)) n.cases.forEach((c, i) => { if (!c.test || typeof c.test.value !== 'string') return; let k = i; while (k < n.cases.length - 1 && !n.cases[k].consequent.length) k++; add(c.test.value, n.cases[k]); });
      if (n.type === 'IfStatement') walk(n.test, (t) => { if (t.type === 'BinaryExpression' && t.operator === '===' && isType(t.left) && typeof t.right.value === 'string') add(t.right.value, n); if (t.type === 'CallExpression' && t.callee.type === 'MemberExpression' && t.callee.property.name === 'includes' && t.callee.object.type === 'Identifier' && f.lists.has(t.callee.object.name) && isType(t.arguments[0])) for (const e of f.lists.get(t.callee.object.name).elements) if (e && typeof e.value === 'string') add(e.value, n); });
    });
  }
  return { doors: [...out.values()], unread };
}

// ── who the code asks for ──
/** what one function asks, and whether it stops for the answer. Memoised by its node */
export function askerOf(model) {
  const memo = new Map(), whole = new Map();
  const nameOf = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null);
  /** the function a call means: of this file, or of the file it is taken from → { f, node } | null */
  const nearest = (f, name, at) => { const all = (f.fns.get(name) || []).filter((d) => at === undefined || (at >= d.from && at <= d.to)); return all.sort((a, b) => (a.to - a.from) - (b.to - b.from))[0] || null; };
  const meant = (f, callee, depth = 0) => {
    if (depth > 4) return null; const own = meantHere(f, callee, depth); if (own) return own;
    const said = f.src.slice(callee.start, callee.end), h = Object.hasOwn(HANDED, said) ? HANDED[said] : null, g = h && model.file(h[0]), d = g && g.ast ? nearest(g, h[1]) : null; return d ? { f: g, node: d.node } : null;
  };
  const meantHere = (f, callee, depth) => {
    if (callee.type === 'Identifier') {
      const own = nearest(f, callee.name, callee.start); if (own) return { f, node: own.node };
      const t = f.takes.get(callee.name); return t && t.member ? out(f, t.at, t.member, depth) : null;
    }
    if (callee.type === 'MemberExpression' && !callee.computed) {
      const o = callee.object, name = callee.property.name;
      if (o.type === 'Identifier' && f.takes.has(o.name) && !f.takes.get(o.name).member) return out(f, f.takes.get(o.name).at, name, depth);
      if (o.type === 'CallExpression' && o.callee.name === 'require' && o.arguments[0] && /^\./.test(String(o.arguments[0].value))) return out(f, o.arguments[0].value, name, depth);
    }
    return null;
  };
  const out = (f, at, name, depth) => { const rel = model.resolve(f.rel, at), g = rel && model.file(rel); if (!g || !g.ast) return null; if (g.fns.has(name)) return { f: g, node: nearest(g, name).node }; const t = g.takes.get(name); return t && t.member ? out(g, t.at, t.member, depth + 1) : g.fns.has(`.${name}`) ? { f: g, node: nearest(g, `.${name}`).node } : null; };
  const isBearer = (c) => c.type === 'MemberExpression' && c.object.type === 'Literal' && !!c.object.regex && /^\^Bearer\\s\+(?:\\S|\(vsst_\|jbt_)/.test(c.object.regex.pattern) && !/\(\\S/.test(c.object.regex.pattern);   // the token's pattern, tested on the spot
  /** `if (req.headers.authorization) return …403`: the same question with no pattern, for any token at all */
  const isHead = (n) => n.type === 'MemberExpression' && !n.computed && n.property.name === 'authorization' && n.object.type === 'MemberExpression' && !n.object.computed && n.object.property.name === 'headers';
  const isParam = (node, callee) => callee.type === 'Identifier' && ((node.id && node.id.name === callee.name) || (node.params || []).some((p) => p.type === 'Identifier' && p.name === callee.name));   // a wrapper calls the handler it was given: that one is read at the door itself
  const isLookUp = (n) => n.callee.type === 'MemberExpression' && !n.callee.computed && /^(?:has|get|set|add|delete)$/.test(n.callee.property.name) && n.arguments[0] && n.arguments[0].type === 'Identifier';   // a WeakMap by the request: a note kept beside it
  const reqs = new Set(['req', 'request']);
  const stops = (c) => { let yes = false; if (!c) return false; walk(c, (n) => { if (n.type === 'ReturnStatement' || n.type === 'ThrowStatement' || n.type === 'BreakStatement') yes = true; }, (n) => !isFn(n)); return yes; };

  /** questions a stretch of code asks anywhere inside it (calls and `_personPage`), its helpers' with them → [{ node, name, level, via }] and what it hands the request to */
  function questions(f, node, seen = new Set()) {
    const asks = [], blind = [];
    walk(node, (n, up) => {
      if (n.type === 'MemberExpression' && !n.computed && n.property.name === '_personPage' && !(up[up.length - 1] || {}).left) asks.push({ node: n, name: '_personPage', level: 'page' });
      if (isHead(n) && up.length && up[up.length - 1].type === 'IfStatement' && up[up.length - 1].test === n) asks.push({ node: n, name: BEARER, level: 'no-token' });
      if (n.type !== 'CallExpression') return;
      if (isBearer(n.callee)) { asks.push({ node: n, name: BEARER, level: 'no-token' }); return; }
      const name = nameOf(n.callee); if (!name || name === 'require') return;
      if (Object.hasOwn(QUESTIONS, name)) { const local = name === 'pressOf' && f.fns.has('pressOf'); if (!local) { asks.push({ node: n, name, level: QUESTIONS[name] }); return; } }
      if (NOTES.includes(name)) return;
      if (Object.hasOwn(BY_DEFAULT, `${f.rel}#${name}`)) { asks.push({ node: n, name: BY_DEFAULT[`${f.rel}#${name}`], level: QUESTIONS[BY_DEFAULT[`${f.rel}#${name}`]] }); return; }
      if (TOKEN_READERS.includes(name)) { asks.push({ node: n, name, level: 'token' }); return; }
      const hands = n.arguments.some((a) => a.type === 'Identifier' && reqs.has(a.name)), to = meant(f, n.callee);
      if (to && !seen.has(to.node)) { const s = summary(to.f, to.node, seen); if (s.asks.length) asks.push({ node: n, name, level: s.level, token: s.token, lets: s.lets, via: s.asks }); if (hands) blind.push(...s.blind.map((b) => b)); }
      else if (!to && hands && !QUIET.has(name) && !isParam(node, n.callee) && !isLookUp(n)) blind.push({ node: n, name: `${f.rel}#${f.src.slice(n.callee.start, n.callee.end).replace(/\s+/g, '').slice(0, 60)}` });
      for (const a of n.arguments) if (a.type === 'ObjectExpression') for (const p of a.properties) if (p.type === 'Property' && p.key && p.key.name === 'pressed') asks.push({ node: p, name: 'pressed', level: 'press' });
    });
    return { asks, blind };
  }
  /** a helper as a whole: the strictest thing it asks, and whether its caller learns the answer (it returns something) */
  function summary(f, node, seen = new Set()) {
    if (memo.has(node)) return memo.get(node); seen = new Set(seen).add(node);
    const q = questions(f, node, seen); let answers = node.type === 'ArrowFunctionExpression' && node.expression; if (!answers) walk(node.body || node, (n) => { if (n.type === 'ReturnStatement' && n.argument) answers = true; }, (n) => !isFn(n) || n === node);
    const body = node.body && node.body.type === 'BlockStatement' ? node.body : null, first = q.asks.length ? Math.min(...q.asks.map((a) => a.node.start)) : 0; let lets = false;
    if (body && first) walk(body, (n) => { if (n.type === 'ReturnStatement' && n.end < first && (!n.argument || n.argument.value === false || n.argument.value === null || (n.argument.type === 'Identifier' && n.argument.name === 'undefined'))) lets = true; }, (n) => !isFn(n));   // `if (!touched.length) return false;` before the question: it is asked of some requests only
    const levels = q.asks.map((a) => a.level).filter((l) => LEVELS.includes(l)), s = { lets: lets || q.asks.some((a) => Object.hasOwn(SOMETIMES, a.name)) || q.asks.some((a) => a.lets && a.level === LEVELS.find((l) => levels.includes(l))), asks: q.asks, blind: q.blind, answers, level: LEVELS.find((l) => levels.includes(l)) || null, token: q.asks.some((a) => a.level === 'token' || a.token) };
    memo.set(node, s); return s;
  }
  /** of these questions, the ones the handler stops for → { hard, part } */
  function held(f, body, asks) {
    const hard = [], part = []; if (!asks.length) return { hard, part };
    const handed = new Set(); walk(body, (n) => { if (n.type === 'CallExpression') for (const a of [n.callee, ...n.arguments]) if (isFn(a)) handed.add(a); });   // `asAct(res, function* () { if (refuse(req)) return …; … })`: that function is the handler
    const inside = (n, x) => x.start >= n.start && x.end <= n.end, named = new Map();
    walk(body, (n) => { if (n.type === 'VariableDeclarator' && n.init) for (const a of asks) if (inside(n.init, a.node)) { const ids = n.id.type === 'Identifier' ? [n.id.name] : n.id.type === 'ObjectPattern' ? n.id.properties.map((p) => p.value && p.value.name).filter(Boolean) : []; for (const id of ids) { if (!named.has(id)) named.set(id, []); named.get(id).push(a); } } });
    const about = (n, x) => asks.some((a) => inside(n, a.node) && (a.node === x || a.node.name === x.name)) || (x.type === 'Identifier' && (() => { let yes = false; walk(n, (t) => { if (t.type === 'Identifier' && t.name === x.name) yes = true; }); return yes; })());
    /** `if (body.x && refuse(…))`, and as well `if (!v.ok && someSetting)`: what stands on the other side of an «and» makes the question one of some requests. `v && !v.ok` is one question */
    const beside = (test, x) => { let other = false; walk(test, (n, up) => { if (n === x) up.forEach((u, i) => { if (u.type === 'LogicalExpression' && u.operator === '&&' && !about(inside(u.left, x) ? u.right : u.left, x)) other = true; }); }); return other; };
    walk(body, (n, up) => {
      const last = n.type === 'IfStatement' && !n.alternate && body.body && body.body.type === 'BlockStatement' && body.body.body[body.body.body.length - 1] === n && asks.some((a) => inside(n.test, a.node) && !Object.hasOwn(QUESTIONS, a.name));   // `if (person(req, res)) answer(…);` and nothing behind it
      if (n.type !== 'IfStatement' || !(last || stops(n.consequent) || stops(n.alternate))) return;
      const deep = up.some((u) => u.type === 'IfStatement' || u.type === 'ConditionalExpression' || u.type === 'SwitchCase' && u !== body);
      const negated = (x) => { let yes = false; walk(n.test, (t) => { if (t.type === 'UnaryExpression' && t.operator === '!' && (t.argument === x || (t.argument.type === 'AwaitExpression' && t.argument.argument === x))) yes = true; }); return yes; };   // `const t = target(req, res); if (!t) return;`: nothing in hand is the refusal
      const take = (a, x) => (deep || Object.hasOwn(SOMETIMES, a.name) || (a.lets && !negated(x)) || beside(n.test, x) ? part : hard).push(a);
      for (const a of asks) if (inside(n.test, a.node)) take(a, a.node);
      walk(n.test, (t, u2) => { if (t.type === 'Identifier' && named.has(t.name) && !(u2.length && u2[u2.length - 1].type === 'MemberExpression' && u2[u2.length - 1].property === t && !u2[u2.length - 1].computed)) for (const a of named.get(t.name)) take(a, t); });
    }, (n) => n === body || !isFn(n) || handed.has(n));
    return { hard, part };
  }

  /** WHO ONE DOOR ASKS FOR */
  const madeBy = (node) => { if (node.type === 'ArrowFunctionExpression' && isFn(node.body)) return node.body; let in_ = null; if (node.body) walk(node.body, (n) => { if (n.type === 'ReturnStatement' && isFn(n.argument)) in_ = n.argument; }, (n) => !isFn(n)); return in_ || node; };   // `const door = (kind) => async (req, res) => …`: the handler is the inner one
  const walker = walkerOf({ walk, meant, notes: (f, name) => NOTES.includes(name),
    asksOf: (f, node) => { const s = summary(f, node); return s.asks.length > 0; },
    questionOf: (f, name, callee) => (Object.hasOwn(QUESTIONS, name) && !(name === 'pressOf' && f.fns.has('pressOf')) ? name : Object.hasOwn(BY_DEFAULT, `${f.rel}#${name}`) ? BY_DEFAULT[`${f.rel}#${name}`] : null),
    bearer: isBearer, head: isHead, known: (f, call) => KNOWN_TO_ALL.includes(f.src.slice(call.start, call.end)) });
  const lineAt = (x) => { const m = /^(.+?):(\d+):\d+/.exec(x); return m && model.file(m[1]) ? `${m[1]}:${lineOf(model.file(m[1]).src, +m[2])}` : x; };
  const argsOf = (door) => door.args || door.node.arguments.slice(1), byNode = (door) => door.kind !== 'address';
  const walked = (door, f) => levelOf(byNode(door) ? walker.message([door.node, ...door.also], f) : walker.door(argsOf(door), f, /^(?:GET|POST|PUT|PATCH|DELETE) /.test(door.at) ? door.at.split(' ')[0] : null));
  return function checksOf(door) {
    const E = Object.hasOwn(ELSEWHERE, door.at) ? ELSEWHERE[door.at] : null; if (E) { const gone = E.stands.find(([at, says]) => !model.files.includes(at) || model.read(at).split(says).length !== 2); return { level: gone ? null : E.who, by: E.by && !gone ? [E.by] : ['elsewhere'], part: (!gone && E.also) || null, partBy: [], noted: [], tokenRead: false, presses: false, ways: () => [], early: [], places: [], unsure: [], gone: gone ? `${gone[0]}, «${gone[1].slice(0, 60)}»` : null }; }
    const f = model.file(door.file), by = new Set(), some = new Set(), unsure = new Set(), noted = new Set(); let partLevel = null, token = false, seenToken = false;
    const strict = (a, b) => (b === null || b === undefined ? a : a === null ? b : LEVELS.indexOf(a) <= LEVELS.indexOf(b) ? a : b);
    const take = (a) => { by.add(a.name); if (a.level === 'token' || a.token) token = true; };
    const body = (node, g = f, seen = new Set([node])) => {
      if (!whole.has(node)) { const q = questions(g, node); whole.set(node, { ...q, ...held(g, node, q.asks) }); } const { asks, blind, hard, part } = whole.get(node);
      for (const a of hard) take(a); for (const a of part) if (!hard.includes(a)) { some.add(a.name); if (LEVELS.includes(a.level)) partLevel = strict(partLevel, a.level); if (a.level === 'token' || a.token) token = true; }
      for (const a of asks) { if (!hard.includes(a) && !part.includes(a)) noted.add(a.name); if (a.level === 'token' || a.token) seenToken = true; }
      // `(req, res) => list(req, res)`: what is handed the request and the answer, and is not asked back, answers by itself
      walk(node, (n, up) => { if (n.type !== 'CallExpression' || seen.size > 12) return; const ids = n.arguments.map((a) => (a.type === 'Identifier' ? a.name : '')); if (!ids.includes('req') || !ids.includes('res') || up.some((u) => u.type === 'IfStatement' || u.type === 'ConditionalExpression')) return; const to = meant(g, n.callee); if (to && !seen.has(to.node)) { seen.add(to.node); body(to.node, to.f, seen); } });
      for (const b of blind) unsure.add(b.name);
    };
    /** a wrapper round the handler: `noStore(person(async (req) => …))`. A judge that it is given by name (`page(press, …)`) is its question */
    const wrapped = (a) => {
      const text = f.src.slice(a.callee.start, a.callee.end), to = meant(f, a.callee), name = nameOf(a.callee) || text.slice(0, 40);
      if (to && madeBy(to.node) !== to.node && !a.arguments.some((x) => isFn(x) || x.type === 'CallExpression' || (x.type === 'Identifier' && nearest(f, x.name, x.start)))) { body(madeBy(to.node), to.f); return; }   // it makes the handler, and is given none
      if (to) { const s = summary(to.f, to.node); if (s.level || s.token) take({ name, level: s.level || 'token', token: s.token }); for (const b of s.blind) unsure.add(b.name); } else if (!/^(?:express\.)?(?:json|raw|text|urlencoded)$/.test(text) && !QUIET.has(name)) unsure.add(`${name}()`);
      for (const x of a.arguments) { if (isFn(x)) body(x); else if (x.type === 'CallExpression') wrapped(x); else if (x.type === 'Identifier') { const h = nearest(f, x.name, x.start); if (!h) continue; const s = summary(f, h.node); if (h.node.params.length < 2 && h.node.expression && s.level) take({ name: x.name, level: s.level, token: s.token }); else body(h.node); } }
    };
    if (byNode(door)) { for (const n of [door.node, ...door.also]) body(n); } else {
      const args = argsOf(door);
      for (const a of args) {
        if (isFn(a)) { body(a); continue; }
        if (a.type === 'CallExpression') { wrapped(a); continue; }
        if (a.type === 'Identifier' || a.type === 'MemberExpression') { const to = meant(f, a); if (to) body(madeBy(to.node), to.f);  else unsure.add(f.src.slice(a.start, a.end).slice(0, 60)); continue; }
      }
    }
    // WHOM IT LETS BY is the walk's answer (scripts/lib/doors-caller.mjs): every way through it, a caller at a time. What was read above says which question that is, and of whom else one is asked
    let w = null; const walk_ = () => (w = w || walked(door, f));
    return {
      get level() { return walk_().level; }, get part() { return strict(walk_().part, partLevel); },
      /** the places where somebody is refused whom the person's page is not → [`file:line`] */
      get places() { const got = walk_().got; return [...new Set(['agent', 'script', 'other'].flatMap((x) => got[x].no))].map((x) => lineAt(x.includes('<') ? `${x.slice(x.lastIndexOf('<') + 1)}:0` : x)); },
      /** by which ways a caller gets on whom a door of this word would stop → [`file:line`] */
      ways: (who) => { const got = walk_().got, stops = { page: ['agent', 'other', 'script'], look: ['agent', 'other'], 'no-token': ['agent'] }[who] || []; return [...new Set(stops.flatMap((x) => got[x].ways))].map(lineAt); },
      /** what is done before it asks, for whoever is refused then → [`what() at file:line`] */
      get early() { const got = walk_().got; return [...new Set(['agent', 'script', 'other'].flatMap((x) => got[x].early))].map((x) => { const [, at, from, to] = /^(.+?):(\d+):(\d+)/.exec(x), src = model.file(at).src, what = src.slice(+from, +to).replace(/\(.*$/s, ''); return BEFORE.includes(what) ? null : `${what}() at ${at}:${lineOf(src, +from)}`; }).filter(Boolean); },
      /** …and of a step in front: where it answers by itself, and hands nothing on */
      get answers() { return walk_().got.person.ways.filter((x) => { const m = /^(.+?):(\d+):(\d+)/.exec(x); return m && !/\bnext\b/.test(model.file(m[1]).src.slice(+m[2], +m[3])); }).map((x) => `line ${lineOf(model.file(x.split(':')[0]).src, +x.split(':')[1])}`); },
      token, by: [...by], partBy: [...some], noted: [...noted].filter((x) => x !== 'pressed' && !by.has(x) && !some.has(x)), tokenRead: token || seenToken, presses: noted.has('pressed') || some.has('pressed') || by.has('pressed'), unsure: [...unsure].filter((x) => !ASKS_NOTHING.includes(x)) };
  };
}
/** what is handed the request and asks nobody who it is: Express's own, and the readers of a body or an address */
const QUIET = new Set(['next', 'json', 'set', 'status', 'send', 'String', 'Number', 'Boolean', 'pipe', 'on', 'once', 'ownOriginOf', 'byOfReq', 'ipOf', 'signInHandle', 'create']);

// ── THE REGISTER (scripts/doors/<module>.cjs): one row a door, and what it says held against the code ──
//   at       `POST /api/x/:id`, `ws:<type>`, `live:<type>`
//   who      whom the door lets in: one of WHO
//   by       what it knows them by: the check's own name, as it stands in the handler; of a door that is not the page's, in words
//   also     [who, when, places]: a stricter question that is asked of some requests only, and in how many places of the handler (left out: in one). Each of them is another
//            kind of request: one taken out is red, one added is to be said
//   layer, billed   as in the tables of verbs (src/automation-keys.js, src/frontend-verbs.js): 'read' | 'act'; and `billed: true` where this very act starts a turn or
//            spends something (left out everywhere else: no word of it is no promise)
//   changes  an act: what is another afterwards, in words
//   verbs    the table of verbs that stands behind it: an address that is one door to many (`:verb`)
// The file is the module that owns the door: ownerOf() answers as src/interface/owners.js does, whose place this takes.
export const WHO = Object.freeze({
  'sign-in': 'whoever passes the gate (src/auth.js)',
  'no-token': 'whoever passes the gate and hands no token of an agent, a job or a key',
  look: "this VibeSpace's own page, and a read over plain http that names no page",
  page: "this VibeSpace's own page, and no token",
  agent: 'who hands the token of a conversation, or of a job where the door takes one',
  frontend: 'a paired front end', hub: 'another VibeSpace', caller: 'an outside system with a token of its own', program: 'a program on this machine', anyone: 'whoever has the address',
});
export const PAGE_WORDS = Object.freeze(['sign-in', 'no-token', 'look', 'page']);
const KEYS = new Set(['at', 'who', 'by', 'also', 'layer', 'changes', 'billed', 'verbs']);
/** what is wrong with the words of one row by themselves → [why] */
export function rowFaults(r) {
  const out = [], no = (why) => out.push(`${r && r.at}: ${why}`); if (!r || typeof r.at !== 'string') return ['a row without `at`'];
  for (const k of Object.keys(r)) if (!KEYS.has(k)) no(`it knows no word «${k}»`);
  if (!Object.hasOwn(WHO, r.who)) no(`who: «${r.who}» is none of ${Object.keys(WHO).join(', ')}`);
  if (r.layer !== 'read' && r.layer !== 'act') no('layer is read or act'); if (r.layer === 'act' && !String(r.changes || '').trim()) no('an act says what it changes'); if (r.layer === 'read' && r.changes !== undefined) no('a read changes nothing');
  if (r.billed !== undefined && r.billed !== true) no('billed is true, or left out');
  if (r.also !== undefined && !(Array.isArray(r.also) && PAGE_WORDS.includes(r.also[0]) && String(r.also[1] || '').trim() && (r.also.length === 2 || (r.also.length === 3 && Number.isInteger(r.also[2]) && r.also[2] > 1)))) no('also is [who, when], and in how many places where it is more than one');
  if (!PAGE_WORDS.includes(r.who) && !String(r.by || '').trim()) no('by: say in words what it knows them by');
  return out;
}
/** …and what the code says otherwise. `cls`: the door class of src/door.js for it, 'socket' for a message */
export function againstCode(r, c, cls) {
  const out = [], no = (why) => out.push(`${r.at}: ${why}`);
  if (c.unsure.length && !(cls === 'road' && !PAGE_WORDS.includes(r.who))) no(`the request is handed to ${c.unsure.join(', ')}, and nobody has read whether that asks who it is: HANDED or ASKS_NOTHING in scripts/lib/doors-model.mjs`);
  if (c.gone) return [`${r.at}: its judge stood in ${c.gone}, and these words are not there once any more: read it again, ELSEWHERE in scripts/lib/doors-model.mjs`];
  const names = String(r.by || '').split(', ').filter(Boolean);
  if (cls === 'road') {   // no gate stands in front of it: what it asks itself is all there is
    if (PAGE_WORDS.includes(r.who) && !names.length) no('it is the road of a socket, where no gate stands in front: say in `by` what it asks'); if (PAGE_WORDS.includes(r.who)) for (const n of names) if (!c.by.includes(n)) no(`the check «${n}» is not in its handler any more, or holds for some requests only`);
  } else if (cls === 'page' || cls === 'socket') {
    const is = c.level || 'sign-in', some = c.part && PAGE_WORDS.indexOf(c.part) > PAGE_WORDS.indexOf(is) ? c.part : null;
    if (!PAGE_WORDS.includes(r.who)) return [...out, `${r.at}: it is a door of the page, and the row says «${r.who}»`];
    if (r.who !== is) no(`the row says «${r.who}», and the code asks for «${is}»${c.by.length ? ` (${c.by.join(', ')})` : ''}${some ? `, and for «${some}» of some requests only` : ''}${LEVELS.indexOf(r.who) < LEVELS.indexOf(is) && c.ways(r.who).length ? `. Somebody else gets on at ${c.ways(r.who).slice(0, 3).join(', ')}` : ''}`);
    if ((r.also ? r.also[0] : null) !== some) no(some ? `of some requests the code asks for «${some}» (${c.partBy.join(', ')}): say so in \`also\`, and when` : 'the row says `also`, and the code asks nothing more of anybody');
    if (c.early.length) no(`it does something before it asks who it is: ${c.early.join(', ')}. Ask first, or name it in BEFORE (scripts/lib/doors-model.mjs)`);
    if (r.also && some && c.places.length && c.places.length !== (r.also[2] || 1)) no(`some requests are asked who they are in ${c.places.length} place${c.places.length > 1 ? 's' : ''} (${c.places.join(', ')}), and the row says ${r.also[2] || 1}`);
    for (const n of names) if (!c.by.includes(n)) no(`the check «${n}» is not in its handler any more`); if (c.by.length && !names.length && c.level && cls === 'page') no(`it asks by ${c.by.join(', ')}: say so in \`by\``);
  } else {
    if (PAGE_WORDS.includes(r.who)) no(`the gate lets it by without a sign-in (src/door.js), and the row says «${r.who}»`);
    if (r.who === 'agent' && !c.tokenRead) no('the row says «agent», and nothing in its handler reads a token');
  }
  return out;
}
/** A ROW FOR A DOOR THAT HAS NONE, as the code stands: to be copied, with what an act changes said in its maker's words. `c`: its checks · `cls`: as above */
export function rowFor(at, c, cls) {
  const q = (s) => `'${String(s).replace(/[\\']/g, '\\$&')}'`, mine = cls === 'page' || cls === 'socket', is = c.level || 'sign-in', some = c.part && PAGE_WORDS.indexOf(c.part) > PAGE_WORDS.indexOf(is) ? c.part : null, read = /^GET /.test(at);
  const who = mine ? [is, c.level ? c.by.join(', ') : ''] : cls === 'road' ? ['sign-in', c.by.join(', ') || 'WHAT IT ASKS'] : c.tokenRead ? ['agent', "a conversation's own token"] : ['anyone', 'WHAT IT KNOWS THEM BY'];
  return `{ at: ${q(at)}, who: ${q(who[0])}${who[1] ? `, by: ${q(who[1])}` : ''}${some ? `, also: [${q(some)}, 'OF WHICH REQUESTS'${c.places.length > 1 ? `, ${c.places.length}` : ''}]` : ''}, layer: ${read ? "'read'" : "'act', changes: 'WHAT IS ANOTHER AFTERWARDS'"} },`;
}
/** the whole register against the whole code → [why]. `rows`: [{ module, row }] · `classOf(door)` */
export function registerFaults({ rows, doors, unread, checksOf, classOf }) {
  const out = [...unread.map((u) => `${u.key}: an address that cannot be read: write it out, or as a list the loop goes over`)], by = new Map(), at = new Map();
  for (const { module, row } of rows) { out.push(...rowFaults(row)); if (!row) continue; if (by.has(row.at)) out.push(`${row.at}: two rows, in ${by.get(row.at).module} and ${module}`); else by.set(row.at, { module, row }); }
  for (const d of doors) { if (d.step) { const own = checksOf(d).answers; if (own.length) out.push(`${d.file}: the step in front of ${d.at.slice(4)} answers by itself (${own.slice(0, 3).join(', ')}): that is a door, and no step`); continue; } if (at.has(d.at)) { at.get(d.at).push(d); continue; } at.set(d.at, [d]); }
  /** the file that has the most rows of the doors registered beside this one */
  const beside = (f) => { const n = new Map(); for (const [a, ds] of at) if (by.has(a) && ds.some((d) => d.file === f)) n.set(by.get(a).module, (n.get(by.get(a).module) || 0) + 1); return [...n].sort((x, y) => y[1] - x[1])[0]?.[0] || '<module>'; };
  for (const [a, ds] of at) { const r = by.get(a); if (!r) { out.push(`${a} (${ds[0].file}): NO ROW. Copy this one into scripts/doors/${beside(ds[0].file)}.cjs, its words in capitals said in yours, and \`billed: true\` in it where it starts a turn or spends something:\n      ${rowFor(a, checksOf(ds[0]), classOf(ds[0]))}`); continue; } for (const d of ds.filter((x) => !x.stands)) out.push(...againstCode(r.row, checksOf(d), classOf(d))); }
  for (const a of by.keys()) if (!at.has(a)) out.push(`${a} (${by.get(a).module}): no such door any more: take its row out`);
  return out;
}
/** what a parameter is filled with. The gate knows some addresses by how long a word in them is (src/door.js): one length alone would show it the page's door */
export const FILLS = Object.freeze(['x', 'abcdefgh', 'abcdefghijklmnopqrstuvwx']);
/** …the class that src/door.js gives an address: 'page' only where it is that with every one of them. `of(sample)` → the class of one request */
export function classOfAll(at, of) { const all = FILLS.map((w) => of(sampleOf(at, w))); return all.find((k) => k !== 'page') || 'page'; }
/** THE GATE'S OWN PATTERNS (`/…/.test(p)` in src/door.js) AGAINST THOSE WORDS: one that no address here meets, whatever it is filled with, knows a word that FILLS has not (its
 *  length, its letters), and the address it is for would pass as the page's own → [why]. `ats`: the addresses of the register */
export function gateFaults(src, ats) {
  const out = [], paths = ats.flatMap((at) => FILLS.map((w) => sampleOf(at, w).path)), ast = parse(src); if (!ast) return ['src/door.js cannot be read']; let n = 0;
  walk(ast, (x) => {
    if (x.type !== 'CallExpression' || x.callee.type !== 'MemberExpression' || !['test', 'exec', 'match'].includes(x.callee.property.name) || ![x.callee.object, ...x.arguments].some((a) => a.type === 'Identifier' && a.name === 'p')) return;
    const re = [x.callee.object, ...x.arguments].find((a) => a.type === 'Literal' && a.regex); n++;
    if (!re) { out.push(`src/door.js: «${src.slice(x.start, x.end)}» is no pattern that stands there: write it out`); return; }
    if (!paths.some((p) => new RegExp(re.regex.pattern, re.regex.flags).test(p))) out.push(`src/door.js lets by ${re.raw}, and no address of the register is that with any of the words ${FILLS.join(', ')}: add one that is to FILLS (scripts/lib/doors-model.mjs)`);
  });
  return n ? out : ['src/door.js: no pattern found in it: what reads them here is out of date'];
}
/** an address as a request would have it: each parameter filled, a pattern by a path it takes → { method, path } */
export function sampleOf(at, fill = 'x') {
  const [m, ...rest] = at.split(' '), p = m === 'USE' ? rest.join(' ').replace(/\/?$/, '/abcdefghijklmnopqrstuvwx/y') : rest.join(' ');   // what is mounted takes everything below it
  const path_ = p.startsWith('/^') ? (p.includes('hook') ? '/hook/x' : p.replace(/^\/\^/, '').replace(/\\\//g, '/').replace(/\(\[[^\]]*\]\{[^}]*\}\)/g, 'x').replace(/\(\?:.*$/, '')) : p.replace(/:([A-Za-z_]\w*)(\([^)]*\))?\??/g, fill).replace(/\*/g, 'x');
  return { method: m === 'ALL' ? 'POST' : m === 'USE' || m === 'UPGRADE' ? 'GET' : m, path: path_ };
}
