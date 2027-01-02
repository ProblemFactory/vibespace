'use strict';
// WHAT A REQUEST UNDER A STRANGER'S NAME IS ANSWERED (row B-e978, lane bl-fleet; src/own-names.js says which name is one). PURE: the request's facts in, a status, headers and a body out; the hub's gate
// (src/auth.js) and the separated form's sign-in road (src/interface/signin.js) both send it. A document gets a page in the browser's language, everything else the same said as JSON.
// THE NAME ON THE PAGE IS A STRANGER'S TEXT: shown escaped and cut, never as a link, and there is NO PRESS that lets it in: a website's own name would stand there with a button. Both ways on are acts at the
// computer VibeSpace runs on, or behind an address that passes already.
const { landingLang } = require('./landing-lang.js');

const NAME_MAX = 120, MARK = 'X-VibeSpace-Refused';
const WORDS = Object.freeze({
  en: { title: 'VibeSpace does not open under this name',
    says: 'You came by the name {name}. No sign-in is on in this VibeSpace, so it opens only by addresses that no website can use: this machine’s own addresses, localhost, and names that exist only inside your network. A website could point its own name at this machine, and read everything here.',
    ways: 'Two ways to go on:',
    signin: 'Turn the sign-in on. On the computer that runs VibeSpace, open {local} and choose ⚙ → System → “Set password…”, or start VibeSpace with {both}. Every name works then.',
    set: 'Or, if this name is yours, tell VibeSpace so: start it with {setting}, or write that address in Settings, under “This instance’s public address”. VibeSpace then also puts it into links it shares.',
    other: 'VibeSpace takes up a name by itself when its page is opened by it over https, but only one, and it has one already. It opens by that one; this one has to be told.',
    also: 'With this address set, machines you reach over SSH may also connect to VibeSpace by it on their own. To stop that, turn off “Move machines to a ws link automatically” in Settings.',
    proxy: 'First: a proxy in front of VibeSpace does not pass this name on. Let it pass the Host header as it came (nginx: {header}); without that, many browsers show the page and never connect.',
    rewrites: 'First: a proxy in front of VibeSpace writes a name of its own, {host}, into the Host header, and VibeSpace does not open by that one either. While no sign-in is on, let the proxy pass the Host header as it came (nginx: {header}). Without that, telling VibeSpace your address may not be enough.',
    knownTitle: 'A proxy gives VibeSpace another name',
    known: 'You came by the name {name}, which VibeSpace opens by. But a proxy in front of it writes another one, {host}, into the Host header, and no sign-in is on: then every name has to be one that VibeSpace knows, or that no website can use. Let the proxy pass the Host header as it came (nginx: {header}).',
    relay: 'This is the public address made at the relay. It opens only while a sign-in is on.' },
  zh: { title: 'VibeSpace 不会在这个名字下打开',
    says: '你是通过名字 {name} 来到这里的。本 VibeSpace 没有开启登录，所以只能通过网站用不了的地址打开：运行 VibeSpace 的设备自己的地址、localhost，以及只在你的网络内部存在的名字。网站可以把它自己的名字指向那台设备，然后读到这里的一切。',
    ways: '有两种办法继续：',
    signin: '开启登录。在运行 VibeSpace 的设备上打开 {local}，选择 ⚙ → 系统 → “设置密码…”；或者启动 VibeSpace 时带上 {both}。之后任何名字都能用。',
    set: '或者，如果这个名字是你自己的，就告诉 VibeSpace：启动时带上 {setting}，或在设置的“本实例的公网地址”里写上这个地址。之后 VibeSpace 也会把它用在它分享的链接里。',
    other: '通过 https 打开页面时，VibeSpace 会自己记住那个名字，但只记一个，而它已经有一个了。用那个名字可以打开；这个名字需要你告诉它。',
    also: '设了这个地址之后，你通过 SSH 连接的设备也可能会自己用它来连接 VibeSpace。不想这样的话，请在设置里关掉“自动把设备转到 ws 链路”。',
    proxy: '首先：VibeSpace 前面的代理没有把这个名字传过来。请让它原样传递 Host 头（nginx：{header}）；否则很多浏览器能显示页面，却一直连不上。',
    rewrites: '首先：VibeSpace 前面的代理在 Host 头里写了它自己的名字 {host}，VibeSpace 同样不会在这个名字下打开。没有开启登录时，请让代理原样传递 Host 头（nginx：{header}）；否则，只把你的地址告诉 VibeSpace 可能还不够。',
    knownTitle: '代理给了 VibeSpace 另一个名字',
    known: '你是通过名字 {name} 来到这里的，VibeSpace 可以在这个名字下打开。但它前面的代理在 Host 头里写了另一个名字 {host}，而且没有开启登录：这时每个名字都必须是 VibeSpace 认识的，或是网站用不了的。请让代理原样传递 Host 头（nginx：{header}）。',
    relay: '这是在中继上建立的公开地址，只有开启登录时才能打开。' },
  ja: { title: 'VibeSpace はこの名前では開きません',
    says: '{name} という名前でここに来ました。この VibeSpace ではサインインが有効になっていないため、ウェブサイトが使えないアドレスでだけ開きます。このマシン自身のアドレス、localhost、そして自分のネットワークの中だけで使われる名前です。ウェブサイトは自分の名前をこのマシンに向けて、ここにあるすべてを読むことができてしまいます。',
    ways: '続けるには 2 つの方法があります。',
    signin: 'サインインを有効にします。VibeSpace が動いているコンピューターで {local} を開き、⚙ → システム →「パスワードを設定…」を選ぶか、{both} を付けて VibeSpace を起動してください。その後はどの名前でも使えます。',
    set: 'または、この名前が自分のものであれば、VibeSpace に伝えてください。{setting} を付けて起動するか、設定の「このインスタンスの公開アドレス」にそのアドレスを書いてください。その後 VibeSpace は、共有するリンクにもこのアドレスを使います。',
    other: 'VibeSpace は、https でページを開いたときの名前を自分で覚えますが、覚えるのは 1 つだけで、すでに 1 つあります。その名前では開きます。この名前は VibeSpace に伝える必要があります。',
    also: 'このアドレスを設定すると、SSH で接続しているマシンも、自分からこのアドレスで VibeSpace に接続することがあります。止めるには、設定の「マシンを自動的に ws リンクへ移行」をオフにしてください。',
    proxy: 'まず、VibeSpace の前にあるプロキシが、この名前を渡していません。Host ヘッダーをそのまま渡すようにしてください（nginx: {header}）。そうしないと、多くのブラウザーではページが表示されても接続できません。',
    rewrites: 'まず、VibeSpace の前にあるプロキシが、Host ヘッダーに自分の名前 {host} を書いており、VibeSpace はその名前でも開きません。サインインが有効でない間は、プロキシが Host ヘッダーをそのまま渡すようにしてください（nginx: {header}）。そうしないと、VibeSpace にアドレスを伝えるだけでは足りないことがあります。',
    knownTitle: 'プロキシが VibeSpace に別の名前を渡しています',
    known: '{name} という名前でここに来ました。VibeSpace はこの名前で開きます。しかし、その前にあるプロキシが Host ヘッダーに別の名前 {host} を書いており、サインインも有効になっていません。この場合、どの名前も、VibeSpace が知っている名前か、ウェブサイトが使えない名前でなければなりません。プロキシが Host ヘッダーをそのまま渡すようにしてください（nginx: {header}）。',
    relay: 'これはリレーで作られた公開アドレスです。サインインが有効な間だけ開きます。' },
});
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function page({ lang, name, local, setting, relay, behind, host, told, other }) {
  const w = WORDS[lang] || WORDS.en, parts = { name, local, setting, host, header: 'proxy_set_header Host $http_host;', both: ['VIBESPACE_SIGNIN=required', 'VIBESPACE_PASSWORD' + '=…'].join(' ') };   // both: a password taken off in the app is not turned on again by the second alone (docs/deployment.md)
  const title = esc(told ? w.knownTitle : w.title), fill = (t) => esc(t).replace(/\{(name|local|setting|both|header|host)\}/g, (m, k) => `<code>${esc(parts[k])}</code>`);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${title}</title></head>`
    + '<body style="font:15px/1.6 system-ui,sans-serif;max-width:640px;margin:10vh auto;padding:0 20px;overflow-wrap:anywhere">'
    + `<h1 style="font-size:20px">${title}</h1><p>${fill(told ? w.known : w.says)}</p>${behind && !told ? `<p>${fill(host ? w.rewrites : w.proxy)}</p>` : ''}${other ? `<p>${fill(w.other)}</p>` : ''}${relay || !setting ? `${relay ? `<p>${esc(w.relay)}</p>` : ''}<p>${fill(w.signin)}</p>` : `<p>${esc(w.ways)}</p><ol><li>${fill(w.signin)}</li><li style="margin-top:8px">${fill(w.set)}<p style="margin:8px 0 0">${fill(w.also)}</p></li></ol>`}</body></html>`;
}

/** → { status, headers, body } for a request that named this VibeSpace by `stranger` = src/own-names.js strangerIn's answer. `port`: the hub's own; `secure`: the connection is TLS. A document gets the page; so does
 *  an OPTIONS that asks for one (src/lib/ws.js, where a proxy hides the name from every plain read). Each carries MARK: a page in front, a proxy's own refusal, has none, and src/lib/ws.js shows only ours.
 *  401 FOR A READ OF /api/home (`path`), as for a sign-in that ended: a page that was open when this VibeSpace was updated runs the older page's code, which asks that read at each socket that fails and knows this one
 *  word; it goes to /login, and from there (src/auth.js) to the front page, which proves its name over https or says why. That read itself proves nothing: any script may make it, and only a page that is OPENED does */
function strangerAnswer({ method = 'GET', headers = {}, stranger = null, port = null, secure = false, path = null } = {}) {
  const h = headers || {}, name = String((stranger && stranger.name) || '').slice(0, NAME_MAX), at = String((stranger && stranger.at) || name).slice(0, NAME_MAX), relay = !!(stranger && stranger.relay), told = !!(stranger && stranger.told);
  const hidden = !!stranger && stranger.from === 'origin';   // only the page's Origin holds the name: a proxy wrote the Host, and forwards nothing
  const base = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', [MARK]: 'stranger_name' };
  if (!((method === 'GET' || method === 'OPTIONS') && String(h.accept || '').includes('text/html'))) {
    const body = JSON.stringify({ error: 'VibeSpace has no sign-in on, so it answers only to addresses that no website can use. ' + (relay ? 'This one was made at the relay: turn a sign-in on.' : 'Turn a sign-in on, or set VIBESPACE_PUBLIC_URL to the address you open it by.'), code: 'stranger_name' });
    return { status: method === 'GET' && path === '/api/home' ? 401 : 403, headers: { ...base, 'Content-Type': 'application/json; charset=utf-8' }, body };
  }
  const proto = (hidden ? /^https:/i.test(String(h.origin || '')) : secure || String(h['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https') ? 'https' : 'http';
  // the port on the page: the one the person used is the likelier (a container maps its own), but where a proxy stands in front that one is the proxy's
  const fronted = hidden || ['x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'forwarded'].some((k) => h[k] != null), used = fronted ? null : (/:(\d{1,5})$/.exec(String(h.host || '')) || [])[1];
  const body = page({ lang: landingLang(h['accept-language']), name: name || '?', relay, behind: !!(stranger && stranger.behind), host: String((stranger && stranger.host) || '').slice(0, NAME_MAX), told, other: !!(stranger && stranger.other) && !relay && !told, local: `http://localhost:${used || port || 3456}`, setting: name && !told ? `VIBESPACE_PUBLIC_URL=${proto}://${at}` : '' });
  return { status: 403, headers: { ...base, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP }, body };
}

module.exports = { strangerAnswer, WORDS, CSP, NAME_MAX, MARK };
