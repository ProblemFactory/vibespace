// src/mount-providers/drive.js — Google Drive (rclone's drive backend, a Google OAuth client: a preset key or the owner's own).
// A row of the storage-provider family (src/mount-providers/index.js lists it in ONE line): PURE — the cells are
// facts, the hooks are this provider's branches of MountManager's generic lifecycle, called with the manager `x`
// (its key, its statics, its engines); the fact predicates (label / adopts / oauthBacked / rootMayBeDenied) get the class `MM`. Moved verbatim from src/mounts.js's per-type switches (lane dc-mount-providers).
'use strict';
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client words it through tr()

module.exports = {
  id: 'drive',
  dirCache: { ttl: '5m', poll: '1m' },   // rclone's own defaults for a ChangeNotify backend: listings kept 5 min, changes polled each minute (poll < ttl)
  oauth: 'google',        // the vendor of the OAuth client the record may lend a channel account (MountManager.OAUTH_CLIENT_VENDOR)
  rcloneType: 'drive',
  presetClient: { idAlone: true, reauthSwitch: true },   // D2: a custom client id alone is its identity; Re-authorize may switch the client
  driveModeDefault: 'mydrive',
  // 主开发 r15291 (2): this storage signs in with the Google client ALL rclone users share — no client of its own, no preset the hub would take
  // (MountManager._driveClient's rule), none its token was minted under, no service account among its extra options. The cell is the way out
  // it can take: 'presets' (the instance has some) or 'none'. A submount signs in through its storage: that row says it
  listFields(m, x) {
    const MM = x.constructor;
    if (m.parentId || !m.tokenEnc || m.clientId || m.mintedClient || Object.keys(m.extraParamsEnc || {}).some((k) => /^(client_id|service_account_file|service_account_credentials|env_auth)$/i.test(k)) || MM._driveClient(m)) return {};
    return { sharedClient: MM.drivePresets().length ? 'presets' : 'none' };
  },
  sharedDrives: true,     // listSharedDrives (`rclone backend drives`)
  oauthBacked: () => true,
  mintedClient: () => true,   // B-e40d: a preset-backed record names the OAuth client its token was minted under (MountManager.refreshClient)
  // ONE Google Drive: a raw rclone record / add of this backend normalizes to this row
  adopts: (rcloneType) => rcloneType === 'drive',
  fromRclone(cfg) {
    const pr = cfg.params || {};
    cfg = { ...cfg, type: 'drive',
      clientId: cfg.clientId || pr.client_id || null,
      clientSecret: cfg.clientSecret || pr.client_secret || undefined,
      token: cfg.token || pr.token,
      driveFolder: cfg.driveFolder || cfg.remotePath || '',
      driveMode: cfg.driveMode || (pr.team_drive ? 'shared-drive' : pr.shared_with_me === 'true' ? 'shared-with-me' : 'mydrive'),
      teamDriveId: cfg.teamDriveId || pr.team_drive,
      rootFolderId: cfg.rootFolderId || pr.root_folder_id,
    };
    return cfg;
  },
  adoptRecord(m, x) {
    const pr = {};
    for (const [k, v] of Object.entries(m.paramsEnc || {})) { try { pr[k] = x._dec(v); } catch {} }
    m.type = 'drive';
    if (pr.client_id && !m.clientId) m.clientId = pr.client_id;
    if (pr.client_secret && !m.clientSecretEnc) m.clientSecretEnc = x._enc(pr.client_secret);
    if (pr.token && !m.tokenEnc) m.tokenEnc = x._enc(pr.token);
    m.driveMode = m.driveMode || (pr.team_drive ? 'shared-drive' : pr.shared_with_me === 'true' ? 'shared-with-me' : 'mydrive');
    if (pr.team_drive && !m.teamDriveId) m.teamDriveId = pr.team_drive;
    if (pr.root_folder_id && !m.rootFolderId) m.rootFolderId = pr.root_folder_id;
    if (!m.parentId) m.driveFolder = m.driveFolder || m.remotePath || '';
    else m.driveFolder = m.driveFolder || m.remotePath || ''; // child too
    // preserve any NON-drive params (rare custom tuning) as extra options
    const DRIVE_KEYS = new Set(['client_id', 'client_secret', 'token', 'scope', 'team_drive', 'shared_with_me', 'root_folder_id']);
    const extra = {};
    for (const [k, v] of Object.entries(m.paramsEnc || {})) if (!DRIVE_KEYS.has(k)) extra[k] = v;
    m.extraParamsEnc = { ...(m.extraParamsEnc || {}), ...extra };
    delete m.rcloneType; delete m.paramsEnc; delete m.remotePath;
  },
  label(m) {
    const scope = m.driveMode === 'shared-with-me' ? ' (shared with me)' : m.driveMode === 'shared-drive' ? ' (shared drive)' : '';
    return 'Google Drive' + scope + (m.driveFolder ? `: ${m.driveFolder}` : '');
  },
  config(m, out, dec, x) {
    Object.assign(out, {
      driveFolder: m.driveFolder, token: dec(m.tokenEnc), clientId: m.clientId, clientSecret: dec(m.clientSecretEnc),
      driveMode: m.driveMode, teamDriveId: m.teamDriveId, rootFolderId: m.rootFolderId, clientPreset: m.clientPreset,
    });
  },
  create(m, cfg, x) {
    // token = the JSON blob printed by `rclone authorize "drive"` (run it
    // on any machine with a browser and paste the result here)
    if (!cfg.token) throw new Error('token required (run: rclone authorize "drive")');
    let tok = String(cfg.token).trim();
    const jsonMatch = tok.match(/\{[\s\S]*\}/); // tolerate the surrounding "Paste the following…" noise
    if (jsonMatch) tok = jsonMatch[0];
    try { JSON.parse(tok); } catch { throw new Error('token must be the JSON printed by rclone authorize'); }
    Object.assign(m, {
      tokenEnc: x._enc(tok),
      driveFolder: String(cfg.driveFolder || '').replace(/^\/+|\/+$/g, ''),
      driveMode: x.constructor._driveMode(cfg.driveMode),
      teamDriveId: cfg.teamDriveId ? String(cfg.teamDriveId).trim() : null,
      rootFolderId: cfg.rootFolderId ? String(cfg.rootFolderId).trim() : null,
      clientId: cfg.clientId || null,
      clientPreset: cfg.clientPreset ? String(cfg.clientPreset) : null,
      clientSecretEnc: cfg.clientSecret ? x._enc(cfg.clientSecret) : null,
    });
    x.constructor.setMinted(m, x, tok);   // B-e40d: the client the sign-in minted this token under (a preset swapped under the key later keeps it)
  },
  child(m, cfg, p, x) {
    m.driveFolder = String(cfg.driveFolder || '').replace(/^\/+|\/+$/g, '');
    if (cfg.driveMode !== undefined) m.driveMode = x.constructor._driveMode(cfg.driveMode);
    if (cfg.teamDriveId !== undefined) m.teamDriveId = cfg.teamDriveId ? String(cfg.teamDriveId).trim() : null;
    if (cfg.rootFolderId !== undefined) m.rootFolderId = cfg.rootFolderId ? String(cfg.rootFolderId).trim() : null;
  },
  updateChild(m, patch, setIf, x) {
    if (patch.driveFolder !== undefined) m.driveFolder = String(patch.driveFolder || '').replace(/^\/+|\/+$/g, '');
    if (patch.driveMode !== undefined) m.driveMode = x.constructor._driveMode(patch.driveMode);
    if (patch.teamDriveId !== undefined) m.teamDriveId = patch.teamDriveId ? String(patch.teamDriveId).trim() : null;
    if (patch.rootFolderId !== undefined) m.rootFolderId = patch.rootFolderId ? String(patch.rootFolderId).trim() : null;
  },
  update(m, patch, setIf, x) {
    if (patch.driveFolder !== undefined) m.driveFolder = String(patch.driveFolder || '').replace(/^\/+|\/+$/g, '');
    if (patch.driveMode !== undefined) m.driveMode = x.constructor._driveMode(patch.driveMode);
    if (patch.teamDriveId !== undefined) m.teamDriveId = patch.teamDriveId ? String(patch.teamDriveId).trim() : null;
    if (patch.rootFolderId !== undefined) m.rootFolderId = patch.rootFolderId ? String(patch.rootFolderId).trim() : null;
    if (patch.clientPreset !== undefined) m.clientPreset = patch.clientPreset ? String(patch.clientPreset) : null;
    setIf('clientId');
    if (patch.clientSecret) m.clientSecretEnc = x._enc(String(patch.clientSecret));
    if (patch.token) {
      let tok = String(patch.token).trim();
      const jm = tok.match(/\{[\s\S]*\}/); if (jm) tok = jm[0];
      JSON.parse(tok); // validate
      const enc = x._enc(tok);   // B-e40d: sealed FIRST — a locked vault refuses here, before the record's client changes
      x.constructor.setMinted(m, x, tok);   // a new token names the client its sign-in minted it under (or none: adopted at its first good refresh)
      m.tokenEnc = enc;
    }
  },
  rclone(m, env, P, R, x) {
    env[P('TYPE')] = 'drive';
    env[P('TOKEN')] = x._dec(m.tokenEnc);
    env[P('SCOPE')] = 'drive';
    if (m.clientId) { env[P('CLIENT_ID')] = m.clientId; if (m.clientSecretEnc) env[P('CLIENT_SECRET')] = x._dec(m.clientSecretEnc); }
    else {
      // Instance-preset client (admin-injected env; record stores the preset KEY — see drivePresets — and, B-e40d, the
      // client its token was minted under, sealed: `mintedClient`, used when the preset under the key names another).
      // B-e40d: the preset's values while they name the client the token was minted under, else the minted client
      const pc = x.constructor.refreshClient(m, x);
      if (pc) { env[P('CLIENT_ID')] = pc.clientId; env[P('CLIENT_SECRET')] = pc.clientSecret; }
    }
    // Cloud-side SCOPE of the mount (2.131.0): shared-with-me / a Shared
    // Drive are separate namespaces in the Drive API — rclone exposes them
    // as per-remote params. Each VibeSpace mount runs its OWN rclone
    // daemon+env, so these are freely per-child (same credential parent,
    // different scopes).
    // root_folder_id ALONE is the mount-one-shared-folder pattern; combining
    // it with shared_with_me breaks path resolution (rclone forum guidance) —
    // an explicit folder id wins over the scope flag.
    if (m.rootFolderId) env[P('ROOT_FOLDER_ID')] = m.rootFolderId;
    else if (m.driveMode === 'shared-with-me') env[P('SHARED_WITH_ME')] = 'true';
    if (m.driveMode === 'shared-drive' && m.teamDriveId) env[P('TEAM_DRIVE')] = m.teamDriveId;
    return `${R}:${m.driveFolder || ''}`;
  },
  reauthClient(m, x) {
    let clientId, clientSecret;
    clientId = m.clientId || undefined;
    clientSecret = m.clientSecretEnc ? x._dec(m.clientSecretEnc) : undefined;
    if (!clientId) {
      const pc = x.constructor._driveClient(m); // record's preset (or single default)
      if (pc) { clientId = pc.clientId; clientSecret = pc.clientSecret; }
    }
    return { clientId, clientSecret };
  },
  writeToken(holder, tok, x) {
    const enc = x._enc(tok);   // B-e40d: sealed FIRST — a locked vault refuses here, before the record's client changes
    x.constructor.setMinted(holder, x, tok);   // a re-authorize (applyDriveToken) names the client its sign-in minted under
    holder.tokenEnc = enc;
  },
  // the CLIENT cells (lane dc-mount-client): pure data GET /api/mounts publishes once (`providers`); src/lib/sidebar-mounts.js
  // renders the sidebar row, the Connect / submount / Edit dialogs and the re-authorize words from them — it names no provider
  client: {
    offersChild: true,   // the sidebar row's ＋ (a submount under it)
    pick: 2, form: 2, pickLabel: 'Google Drive', tag: 'Drive',
    names: { product: 'Google Drive', signin: 'Google' }, signins: { drive: 'Google' },
    driveReauth: true, presets: true,
    clientSwitch: { identity: 'id', customStart: true, authBase: '/api/mounts/gdrive-auth' },
    widgets: ['drive-connect', 'shared-drives'],
    // r15291 (2): the own client chosen with an empty field — the hub would sign in with the shared one and say nothing
    submit: { client: { choice: 'clientChoice', need: { shared: i18nKey('Enter the client ID and secret first, or choose the built-in client.'), preset: i18nKey('Enter the client ID and secret first, or choose a preset.') } }, drop: ['clientChoice'] },
    // r15291 (2): the row's quiet line, by the list cell `sharedClient`. The date is the one the program's own notice (v1.76.1) and its maintainer
    // (2026-11-26) name; the page still says «during 2026», their older word
    sharedClient: {
      page: 'https://rclone.org/drive/#making-your-own-client-id',
      none: i18nKey('This storage signs in to Google with a client that all rclone users share; it will be heavily rate limited from 1 April 2027. When no file waits to be uploaded, enter your own OAuth client in Edit and sign in again.'),
      presets: i18nKey('This storage signs in to Google with a client that all rclone users share; it will be heavily rate limited from 1 April 2027. When no file waits to be uploaded, choose a preset or enter your own OAuth client in Edit, and sign in again.'),
    },
    child: {
      path: { key: 'driveFolder', label: i18nKey('Folder path'), placeholder: 'My Folder/sub' },
      extra: [
        // Submounts are the natural home for cloud-side scopes (user
        // insight): ONE authorized credential, N children each pointing at
        // My Drive / a Shared drive / shared-with-me — no re-auth ever
        // (each child runs its own rclone daemon+env over the parent creds).
        { key: 'driveMode', label: i18nKey('Cloud-side scope'), type: 'select',
          options: [['mydrive', 'My Drive'], ['shared-with-me', i18nKey('Shared with me')], ['shared-drive', i18nKey('Shared drive (team)')]] },
        { key: 'teamDriveId', label: i18nKey('Shared drive'), placeholder: i18nKey('click “List shared drives” or paste an id'), when: { driveMode: 'shared-drive' } },
        { key: 'rootFolderId', label: i18nKey('Folder ID (advanced — mount ONE shared folder)'), placeholder: '1AbC…',
          hint: i18nKey('From the folder’s Drive URL. Mounts just that folder — the way to mount a single folder someone shared with you (keep scope = My Drive).'),
          when: { driveMode: { not: 'shared-drive' } } },
      ],
    },
    edit: [
      { key: 'driveFolder', label: i18nKey('Folder path (optional)'), placeholder: 'My Folder/sub' },
      { key: 'driveMode', label: i18nKey('Cloud-side scope'), default: 'mydrive', type: 'select', options: [['mydrive', 'My Drive'], ['shared-with-me', i18nKey('Shared with me')], ['shared-drive', i18nKey('Shared drive (team)')]] },
      { key: 'teamDriveId', label: i18nKey('Shared drive id'), placeholder: '0AbC…' },
      { key: 'rootFolderId', label: i18nKey('Folder ID (advanced)'), placeholder: '1AbC…' },
      { key: 'clientPreset', label: i18nKey('OAuth client'), type: 'select', options: [['', i18nKey('(custom / built-in client)')]], presets: true },
      { key: 'token', label: i18nKey('OAuth token'), placeholder: '{"access_token":…}', type: 'textarea' },
      { key: 'clientId', label: i18nKey('Custom OAuth client id (when no preset)') },
      { key: 'clientSecret', label: i18nKey('Custom OAuth client secret') },
    ],
    editChild: [
      { key: 'driveFolder', label: i18nKey('Folder path (optional)'), placeholder: 'My Folder/sub' },
      { key: 'driveMode', label: i18nKey('Cloud-side scope'), default: 'mydrive', type: 'select', options: [['mydrive', 'My Drive'], ['shared-with-me', i18nKey('Shared with me')], ['shared-drive', i18nKey('Shared drive (team)')]] },
      { key: 'teamDriveId', label: i18nKey('Shared drive id'), placeholder: '0AbC…' },
      { key: 'rootFolderId', label: i18nKey('Folder ID (advanced)'), placeholder: '1AbC…' },
    ],
    connect: [
      { key: 'token', label: i18nKey('Google Drive access'), type: 'textarea', placeholder: i18nKey('press “Connect Google Drive” — no terminal needed'), hint: i18nKey('Advanced: you can also paste the JSON from `rclone authorize "drive"` run elsewhere.') },
      { key: 'driveFolder', label: i18nKey('Folder (optional, blank = whole Drive)'), placeholder: 'Projects/Data' },
      { key: 'clientChoice', label: i18nKey('OAuth client'), type: 'select', clients: { builtin: i18nKey('Built-in client (shared by all rclone users)') }, value: { preset: 'custom' },   // r15291 (2): the own client first, the shared one last
        // lane cluster-presets (P3): no company client is SAID, never just an absent option
        hint: { presets: i18nKey('Pick the preset matching your Google account\'s organization; external accounts may see a one-time "unverified app" warning.'), none: [i18nKey('The built-in client comes last: all rclone users share it, and it will be heavily rate limited from 1 April 2027.'), i18nKey('How to make your own: rclone.org/drive')],
          shared: i18nKey('The built-in client comes last: all rclone users share it, and it will be heavily rate limited from 1 April 2027.') } },   // `shared`: presets, none of them the hub's own pick — said below their sentence
      { key: 'clientId', label: i18nKey('Custom OAuth client ID'), placeholder: '….apps.googleusercontent.com', when: { clientChoice: 'custom' } },
      { key: 'clientSecret', label: i18nKey('Custom OAuth client secret'), type: 'password', when: { clientChoice: 'custom' } },
      { key: 'driveMode', label: i18nKey('Cloud-side scope'), type: 'select',
        options: [['mydrive', 'My Drive'], ['shared-with-me', i18nKey('Shared with me')], ['shared-drive', i18nKey('Shared drive (team)')]],
        hint: i18nKey('“Shared with me” and Shared drives are separate spaces in Google Drive — this picks which one the mount shows; the folder path is inside it.') },
      { key: 'teamDriveId', label: i18nKey('Shared drive'), placeholder: i18nKey('click “List shared drives” (needs access above) or paste an id') },
      { key: 'rootFolderId', label: i18nKey('Folder ID (advanced — mount ONE shared folder)'), placeholder: '1AbC…', advanced: true,
        hint: i18nKey('From the folder’s Drive URL. Mounts just that folder — the way to mount a single folder someone shared with you (keep scope = My Drive).') },
    ],
  },
};
