// src/mount-providers/onedrive.js — Microsoft OneDrive (rclone's onedrive backend; the drive id is resolved through Graph).
// A row of the storage-provider family (src/mount-providers/index.js lists it in ONE line): PURE — the cells are
// facts, the hooks are this provider's branches of MountManager's generic lifecycle, called with the manager `x`
// (its key, its statics, its engines); the fact predicates (label / adopts / oauthBacked / rootMayBeDenied) get the class `MM`. Moved verbatim from src/mounts.js's per-type switches (lane dc-mount-providers).
'use strict';
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client words it through tr()

module.exports = {
  id: 'onedrive',
  // B-edbe (the owner's word «同意，两项都加», 主开发 r7281 / r7284 — a scan by one agent drew the provider's throttle within minutes,
  // then minutes of very slow listings): the STARTING values, in this ONE place (the coordinator's measured run after the release
  // may move them here). Listings kept a DAY (主开发 r19000; an hour before): OneDrive polls (ChangeNotify), so a change made elsewhere still shows within the
  // poll's minute and a folder read again within the day costs no call (poll < ttl). `stale`: the program asks for changes from a place it was given at its
  // start and moves on with each answer; a place that OneDrive has forgotten is refused at every question from then on and never told to anybody, so behind a silence
  // longer than this the hub has the program drop its listings each hour (src/mounts.js `heard`, `_forgets`). The cap: rclone --tpslimit / --tpslimit-burst
  // (src/mount-argv.js rateArgs) counts EVERY HTTP transaction of this mount's process — listings, each read chunk, each upload
  // chunk, the poll's own calls; four saved up while idle keep an ordinary folder open instant (one or two calls); a bulk copy of many
  // SMALL files runs at about one file a second (a large file is not slowed). THE BURST 4 (主开发 r10315, the owner's word of
  // 2026-12-08 «都做吧»; 20 from B-edbe until then): after an idle spell at most 4 requests leave at once, then 2 a second — the burst
  // of 20 could meet a provider that answers a burst with a refusal, and its Retry-After then holds every call of the mount (rclone's
  // pacer); reading many folders or files at once after idle starts a few seconds slower. Read at a daemon's START: a mount connected
  // before keeps its burst until its next connect, nothing is torn down for it
  dirCache: { ttl: '24h', poll: '1m', stale: '24h' },
  // the China region gives no list of changes: the program switches its question off there (backend/onedrive/onedrive.go at v1.76.1), so nothing would shorten a day. Kept the hour it had
  dirCacheFor: (m) => (m.region === 'cn' ? { ttl: '1h' } : null),
  rate: { tps: 2, burst: 4 },
  // 主开发 r10191 / r10195 (the owner's word, 2026-12-08: «change it»): this row's mount program talks HTTP/1.1 — src/mount-argv.js
  // httpArgs, the ONE place rclone's --disable-http2 is written; the person's setting mounts.onedriveHttp1 turns it back. Why: rclone's
  // own behaviour, read on a stand-in (test-mount-silent-stream's rows), never a claim about a person's mount — under HTTP/2 it goes on
  // using a connection that stopped replying while another request is written to it inside its timeout; under HTTP/1.1 it leaves that
  // connection after the timeout, and other requests ride connections of their own
  http1: true,
  oauth: 'microsoft',
  rcloneType: 'onedrive',
  oauthBacked: () => true,
  whose: (get) => get('DRIVE_ID'),   // whose storage a start is of (src/vfs-cache-carry.js whoseOf; `get` = a setting the program was given): the drive's id
  adopts: (rcloneType) => rcloneType === 'onedrive',
  label: (m) => 'OneDrive' + (m.driveType && m.driveType !== 'personal' ? ` (${m.driveType})` : '') + (m.remotePath ? `: ${m.remotePath}` : ''),
  fromRclone(cfg) {
    const pr = cfg.params || {};
    cfg = { ...cfg, type: 'onedrive',
      token: cfg.token || pr.token,
      remotePath: cfg.remotePath || '',
      driveId: cfg.driveId || pr.drive_id || null,
      driveType: cfg.driveType || pr.drive_type || 'personal',
      region: cfg.region || pr.region || null,
      clientId: cfg.clientId || pr.client_id || null,
      clientSecret: cfg.clientSecret || pr.client_secret || undefined,
    };
    return cfg;
  },
  adoptRecord(m, x) {
    const pr = {};
    for (const [k, v] of Object.entries(m.paramsEnc || {})) { try { pr[k] = x._dec(v); } catch {} }
    m.type = 'onedrive';
    if (pr.token && !m.tokenEnc) m.tokenEnc = x._enc(pr.token);
    if (pr.client_id && !m.clientId) m.clientId = pr.client_id;
    if (pr.client_secret && !m.clientSecretEnc) m.clientSecretEnc = x._enc(pr.client_secret);
    if (pr.drive_id && !m.driveId) m.driveId = pr.drive_id;
    m.driveType = m.driveType || pr.drive_type || 'personal';
    if (pr.region && !m.region) m.region = pr.region;
    m.remotePath = m.remotePath || '';
    const DK = new Set(['token', 'client_id', 'client_secret', 'drive_id', 'drive_type', 'region']);
    const extra = {};
    for (const [k, v] of Object.entries(m.paramsEnc || {})) if (!DK.has(k)) extra[k] = v;
    m.extraParamsEnc = { ...(m.extraParamsEnc || {}), ...extra };
    delete m.rcloneType; delete m.paramsEnc;
  },
  config(m, out, dec, x) {
    Object.assign(out, {
      token: dec(m.tokenEnc), remotePath: m.remotePath, driveId: m.driveId, driveType: m.driveType || 'personal',
      region: m.region, clientId: m.clientId, clientSecret: dec(m.clientSecretEnc),
    });
  },
  create(m, cfg, x) {
    if (!cfg.token) throw new Error('token required — use "Connect OneDrive" (guided sign-in)');
    let tok = String(cfg.token).trim();
    const jm = tok.match(/\{[\s\S]*\}/); if (jm) tok = jm[0];
    try { JSON.parse(tok); } catch { throw new Error('token must be the JSON printed by rclone authorize'); }
    Object.assign(m, {
      tokenEnc: x._enc(tok),
      remotePath: String(cfg.remotePath || cfg.driveFolder || '').replace(/^\/+|\/+$/g, ''),
      driveId: cfg.driveId ? String(cfg.driveId).trim() : null,
      driveType: cfg.driveType || 'personal',
      region: cfg.region || null,
      clientId: cfg.clientId || null,
      clientSecretEnc: cfg.clientSecret ? x._enc(cfg.clientSecret) : null,
    });
  },
  child(m, cfg, p, x) {
    m.remotePath = String(cfg.remotePath || cfg.driveFolder || '').replace(/^\/+|\/+$/g, '');
  },
  update(m, patch, setIf, x) {
    if (patch.remotePath !== undefined) m.remotePath = String(patch.remotePath || '').replace(/^\/+|\/+$/g, '');
    if (patch.driveId !== undefined) m.driveId = patch.driveId ? String(patch.driveId).trim() : null;
    if (patch.driveType !== undefined) m.driveType = patch.driveType || 'personal';
    if (patch.region !== undefined) m.region = patch.region || null;
    setIf('clientId');
    if (patch.clientSecret) m.clientSecretEnc = x._enc(String(patch.clientSecret));
    if (patch.token) { let t = String(patch.token).trim(); const jm = t.match(/\{[\s\S]*\}/); if (jm) t = jm[0]; JSON.parse(t); m.tokenEnc = x._enc(t); }
  },
  rclone(m, env, P, R, x) {
    env[P('TYPE')] = 'onedrive';
    env[P('TOKEN')] = x._dec(m.tokenEnc);
    if (m.driveId) env[P('DRIVE_ID')] = m.driveId;
    if (m.driveType) env[P('DRIVE_TYPE')] = m.driveType;
    if (m.region) env[P('REGION')] = m.region;
    if (m.clientId) { env[P('CLIENT_ID')] = m.clientId; if (m.clientSecretEnc) env[P('CLIENT_SECRET')] = x._dec(m.clientSecretEnc); }
    return `${R}:${m.remotePath || ''}`;
  },
  async preMount(m, id, x) {
    // OneDrive backstop: rclone refuses to create the fs without a resolved
    // drive_id/drive_type — resolve via Graph before spawning (an honest
    // error instead of rclone's cryptic "upgrading from older versions" one;
    // on success the ids persist on the record). Error recorded on the row
    // like the mountpoint branch — the route reply alone never reaches it.
    if (!m.driveId) {
      try { await x._resolveOneDriveDrive(m); x._save(); }
      catch (e) { x._errors.set(id, x._sayE(id, e)); x._notify(); throw e; }   // B-af94: a coded refusal keeps its code on the row
    }
  },
  reauthClient(m, x) {
    return { backend: 'onedrive', clientId: m.clientId || undefined, clientSecret: m.clientSecretEnc ? x._dec(m.clientSecretEnc) : undefined };
  },
  writeToken(holder, tok, x) {
    holder.tokenEnc = x._enc(tok);
  },
  async afterToken(holder, x) {
    // Fresh token in hand — resolve the OneDrive drive now (best-effort;
    // the mount-time backstop retries and reports honestly if this fails).
    if (!holder.driveId) {
      try { await x._resolveOneDriveDrive(holder); x._save(); } catch {}
    }
  },
  // the CLIENT cells (lane dc-mount-client): pure data GET /api/mounts publishes once (`providers`); src/lib/sidebar-mounts.js
  // renders the sidebar row, the Connect / submount / Edit dialogs and the re-authorize words from them — it names no provider
  client: {
    offersChild: true,   // the sidebar row's ＋ (a submount under it)
    pick: 3, form: 4, pickLabel: 'OneDrive', tag: 'OneDrive',
    names: { product: 'OneDrive', signin: 'Microsoft' }, signins: { onedrive: 'Microsoft' },
    driveReauth: true,
    widgets: [{ oauth: { tokenKey: 'onedriveToken', backend: 'onedrive', label: i18nKey('Connect OneDrive') } }],
    submit: { map: { token: 'onedriveToken' }, orNull: { clientId: 'onedriveClientId' }, orUndef: { clientSecret: 'onedriveClientSecret' }, drop: ['onedriveToken', 'onedriveClientId', 'onedriveClientSecret'] },
    child: { path: { key: 'remotePath', label: i18nKey('Folder path'), placeholder: 'Documents/sub' } },
    edit: [
      { key: 'remotePath', label: i18nKey('Folder (optional)'), placeholder: 'Documents/Projects' },
      { key: 'driveType', label: i18nKey('Account type'), default: 'personal', type: 'select', options: [['personal', i18nKey('Personal')], ['business', i18nKey('Work / School')], ['documentLibrary', i18nKey('SharePoint library')]] },
      { key: 'driveId', label: i18nKey('Drive ID (advanced)'), placeholder: 'b!…' },
      { key: 'clientId', label: i18nKey('Custom OAuth client id (optional)') },
      { key: 'clientSecret', label: i18nKey('Custom OAuth client secret') },
      { key: 'token', label: i18nKey('OAuth token (re-run Connect OneDrive to replace)'), type: 'textarea' },
    ],
    editChild: [{ key: 'remotePath', label: i18nKey('Folder path'), placeholder: 'Documents/sub' }],
    connect: [
      { key: 'onedriveToken', label: i18nKey('OneDrive access'), type: 'textarea', placeholder: i18nKey('press “Connect OneDrive” — no terminal needed') },
      { key: 'driveType', label: i18nKey('Account type'), type: 'select',
        options: [['personal', i18nKey('Personal')], ['business', i18nKey('Work / School (OneDrive for Business)')], ['documentLibrary', i18nKey('SharePoint document library')]] },
      { key: 'remotePath', label: i18nKey('Folder (optional, blank = whole drive)'), placeholder: 'Documents/Projects' },
      { key: 'driveId', label: i18nKey('Drive ID (advanced — a specific/shared drive)'), placeholder: 'b!… (blank = your main drive)', advanced: true },
      { key: 'onedriveClientId', label: i18nKey('Custom OAuth client ID (optional — own Azure app)'), placeholder: i18nKey('leave blank to use the built-in client'), advanced: true },
      { key: 'onedriveClientSecret', label: i18nKey('Custom OAuth client secret (optional)'), type: 'password', advanced: true },
    ],
  },
};
