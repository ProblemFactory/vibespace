// row B-2565 «Connections» — THE STAND-IN of the sign-in dialog's real-run suite (scripts/test-connection-sign-in-chrome.mjs) and of its
// FAST TWIN (scripts/test-connection-engine.mjs ⑩, 主开发 r7403 (2)): ONE set of premises — the declaration, the tool's two lines, the
// dialog's elements, the words a person reads and presses — read by both, so a wrong premise is red in the lane's own fast gate before
// the real run ever reads it. Everything here is made up: no real tool, no real address, nothing fetched.
export const CODE = 'WXYZ-4821';
export const APPROVAL_HOST = '127.0.0.1:9';
export const LINK = `https://${APPROVAL_HOST}/device`;
/** the declared form the product reads: <before> <address> <codeWord> <code> (the measure's M3) */
export const FORM_LINE = `To sign in, open ${LINK} code ${CODE}`;
/** a line the declared reader does NOT take: the tool's own words are then the person's only road to the code */
export const LONG_LINE = `To sign in to the made-up service, open ${LINK}/${'a-long-path-segment/'.repeat(6)}?client=vs-standin-cli&scope=all and then enter the code ${CODE} within ten minutes`;
export const decl = (label, command) => ({ kind: 'cli-login', label, command, verbs: { status: ['status'], signIn: ['login'], renew: ['login', '--renew'] },
  statusReading: { signedIn: { fields: ['user'] }, signedOut: { exits: [3] } }, approvalLine: { before: 'To sign in, open', codeWord: 'code' }, approvalHost: APPROVAL_HOST, env: [] });
/** the dialog's elements the real-run suite reads */
export const CLASSES = Object.freeze(['conn-signin-dialog', 'conn-signin-state', 'conn-signin-acts', 'conn-signin-said', 'conn-signin-code', 'conn-signin-open']);
/** the words a person reads and presses, by the product's own keys — and their Chinese rows (src/lib/i18n-zh.js) */
export const WORDS = Object.freeze({
  en: { sign: 'Sign in…', renew: 'Renew the sign-in…', check: 'Check now', stop: 'Stop this sign-in', waiting: 'Waiting for your approval.', removed: 'This connection was removed.', settings: 'Open in Settings…' },
  zh: { sign: '登录…', renew: '续期…', check: '现在查看', stop: '停止这次登录', waiting: '正在等待你的批准。', removed: '这个连接已被移除。', settings: '在设置中打开…' },
});
