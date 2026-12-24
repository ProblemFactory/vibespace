// rclone-settings — r15567 / r16166 (lane bl-storage): EVERY setting of the eight kinds of storage VibeSpace knows by name, and every flag of rclone's that
// is no kind's, READ ONE BY ONE in the vendor's source and in its own list of flags (docs/content/flags.md) at the version below: does it say WHERE the saved
// sign-in goes, start a program, or yield a sign-in? The answers stand in scripts/test-channel-api-address.mjs. scripts/test-channel-api-rclone.mjs asks the
// real program for its own names: one that does not stand here is RED by its name, however it ends, until somebody has read it and written it down here.
// HIDDEN ONES (r16752): the vendor can hide a setting or a flag from its lists; it is taken all the same. A kind's hidden SETTING is named by the program's
// `config providers`, so the row on the real program is red for it (dropbox.batch_commit_timeout, missed in the list of flags, was found so). A hidden FLAG
// of no kind is named by no list that row reads: those below were read in the source, and a new one is NOT seen by it.
export const READ_AT = 'v1.76.1';
export const SETTINGS = Object.freeze({
  box: ('client_id client_secret token auth_url token_url client_credentials root_folder_id box_config_file config_credentials access_token box_sub_type '
    + 'upload_cutoff commit_retries list_chunk owned_by impersonate encoding description').split(' '),
  drive: ('client_id client_secret token auth_url token_url client_credentials scope root_folder_id service_account_file service_account_credentials team_drive '
    + 'auth_owner_only use_trash copy_shortcut_content skip_gdocs show_all_gdocs skip_checksum_gphotos shared_with_me trashed_only starred_only formats '
    + 'export_formats import_formats allow_import_name_change use_created_date use_shared_date list_chunk impersonate alternate_export upload_cutoff '
    + 'chunk_size acknowledge_abuse keep_revision_forever size_as_quota v2_download_min_size pacer_min_sleep pacer_burst server_side_across_configs '
    + 'disable_http2 stop_on_upload_limit stop_on_download_limit skip_shortcuts skip_dangling_shortcuts resource_key fast_list_bug_fix metadata_owner '
    + 'metadata_permissions metadata_labels metadata_enforce_expansive_access encoding env_auth description').split(' '),
  dropbox: ('client_id client_secret token auth_url token_url client_credentials chunk_size impersonate impersonate_admin shared_files shared_folders '
    + 'skip_shared_folders skip_unowned_folders pacer_min_sleep encoding root_namespace export_formats skip_exports show_all_exports batch_mode batch_size '
    + 'batch_timeout batch_commit_timeout description').split(' '),
  onedrive: ('client_id client_secret token auth_url token_url client_credentials region upload_cutoff tenant_url tenant_api_version chunk_size drive_id drive_type '
    + 'root_folder_id access_scopes tenant disable_site_permission expose_onenote_files server_side_across_configs list_chunk no_versions hard_delete '
    + 'link_scope link_type link_password hash_type av_override delta metadata_permissions encoding description').split(' '),
  s3: ('provider env_auth access_key_id secret_access_key region endpoint location_constraint acl bucket_acl requester_pays server_side_encryption '
    + 'sse_customer_algorithm sse_kms_key_id sse_customer_key sse_customer_key_base64 sse_customer_key_md5 storage_class upload_cutoff chunk_size '
    + 'max_upload_parts copy_cutoff disable_checksum shared_credentials_file profile session_token role_arn role_session_name role_session_duration '
    + 'role_external_id upload_concurrency force_path_style v2_auth use_dual_stack use_accelerate_endpoint use_arn_region leave_parts_on_error list_chunk '
    + 'list_version list_url_encode no_check_bucket no_head no_head_object encoding memory_pool_flush_time memory_pool_use_mmap disable_http2 download_url '
    + 'directory_markers use_multipart_etag use_unsigned_payload use_presigned_request use_data_integrity_protections versions version_at version_deleted '
    + 'decompress might_gzip use_accept_encoding_gzip no_system_metadata sts_endpoint use_already_exists use_multipart_uploads list_versions_oldest_first '
    + 'use_x_id sign_accept_encoding directory_bucket sdk_log_mode ibm_api_key ibm_resource_instance_id ibm_iam_endpoint object_lock_mode '
    + 'object_lock_retain_until_date object_lock_legal_hold_status bypass_governance_retention bucket_object_lock_enabled object_lock_set_after_upload '
    + 'object_lock_supported description').split(' '),
  sftp: ('host user port pass key_pem key_file key_file_pass pubkey pubkey_file known_hosts_file pin_host_key host_keys key_use_agent use_insecure_cipher '
    + 'disable_hashcheck ask_password path_override encoding set_modtime shell_type hashes md5sum_command sha1sum_command crc32sum_command sha256sum_command '
    + 'blake3sum_command xxh3sum_command xxh128sum_command skip_links subsystem server_command use_fstat disable_concurrent_reads disable_concurrent_writes '
    + 'multithread_upload idle_timeout chunk_size concurrency connections set_env ciphers key_exchange macs host_key_algorithms ssh socks_proxy http_proxy '
    + 'copy_is_hardlink description').split(' '),
  smb: ('host user port pass domain spn workstation use_kerberos idle_timeout hide_special_share case_insensitive kerberos_ccache encoding description').split(' '),
  webdav: ('url vendor user pass bearer_token bearer_token_command encoding headers pacer_min_sleep nextcloud_chunk_size owncloud_exclude_shares '
    + 'owncloud_exclude_mounts auth_redirect unix_socket description').split(' '),
});
export const FLAGS_OF_NO_KIND = Object.freeze(('check-first checksum compare-dest copy-dest cutoff-mode ignore-case-sync ignore-checksum ignore-existing ignore-size ignore-times immutable inplace '
    + 'links max-backlog max-duration max-transfer metadata modify-window multi-thread-chunk-size multi-thread-cutoff multi-thread-streams '
    + 'multi-thread-write-buffer-size name-transform no-check-dest no-traverse no-update-dir-modtime no-update-modtime order-by partial-suffix refresh-times '
    + 'server-side-across-configs size-only streaming-upload-cutoff update backup-dir delete-after delete-before delete-during fix-case ignore-errors '
    + 'list-cutoff max-delete max-delete-size suffix suffix-keep-extension track-renames track-renames-strategy dry-run interactive verbose '
    + 'allow-https-downgrade bind bwlimit bwlimit-file ca-cert client-cert client-key client-pass contimeout disable-http-keep-alives disable-http2 dscp '
    + 'expect-continue-timeout header header-download header-upload http-proxy max-connections no-check-certificate no-gzip-encoding timeout tpslimit '
    + 'tpslimit-burst use-cookies user-agent buffer-size checkers transfers ask-password auto-confirm cache-dir color config default-time disable '
    + 'error-on-no-transfer fs-cache-expire-duration fs-cache-expire-interval human-readable kv-lock-time low-level-retries max-buffer-memory no-console '
    + 'no-unicode-normalization password-command retries retries-sleep temp-dir use-mmap use-server-modtime cpuprofile dump dump-bodies dump-headers '
    + 'memprofile delete-excluded exclude exclude-from exclude-if-present files-from files-from-raw files-from0 filter filter-from hash-filter ignore-case '
    + 'include include-from max-age max-depth max-size metadata-exclude metadata-exclude-from metadata-filter metadata-filter-from metadata-include '
    + 'metadata-include-from min-age min-size fast-list log-file log-file-compress log-file-max-age log-file-max-backups log-file-max-size log-format '
    + 'log-level log-systemd max-stats-groups progress progress-terminal-title quiet stats stats-file-name-length stats-log-level stats-one-line '
    + 'stats-one-line-date stats-one-line-date-format stats-unit syslog syslog-facility use-json-log metadata-mapper metadata-set rc rc-addr rc-allow-host '
    + 'rc-allow-origin rc-baseurl rc-cert rc-client-ca rc-enable-metrics rc-files rc-htpasswd rc-job-expire-duration rc-job-expire-interval rc-key '
    + 'rc-max-header-bytes rc-min-tls-version rc-no-auth rc-pass rc-realm rc-response-header rc-salt rc-serve rc-serve-no-modtime rc-server-read-timeout '
    + 'rc-server-write-timeout rc-template rc-user rc-user-from-header metrics-addr metrics-allow-origin metrics-baseurl metrics-cert metrics-client-ca '
    + 'metrics-htpasswd metrics-key metrics-max-header-bytes metrics-min-tls-version metrics-pass metrics-realm metrics-response-header metrics-salt '
    + 'metrics-server-read-timeout metrics-server-write-timeout metrics-template metrics-user metrics-user-from-header').split(' '));
/** hidden from the program's own list of flags on this system, as read in the vendor's tables of options (fs/config.go, fs/filter, fs/log, fs/rc) */
export const HIDDEN_FLAGS = Object.freeze('windows-event-log-level rc-web-gui rc-web-gui-update rc-web-gui-force-update rc-web-gui-no-open-browser rc-web-fetch-url'.split(' '));
/** r17035 (lane bl-storage): DOES A FLAG TAKE THE NEXT WORD? as READ at the version above: rclone's own flags in docs/content/flags.md (the word behind a name is its value's kind; a yes or
 *  no has none, `count` is one) and in fs/config.go (the kind of each default), the commands' own in cmd/{copy,sync,move,delete,rmdirs,link,copyurl} and fs/operations/operationsflags. Not every flag:
 *  the ones that were read. src/channel-api.js `rclonePaths` reads past a flag only by its own list: each of those stands here with the same answer, and what stands here and not there has its reason in
 *  NOT_READ_PAST (主开发 r17094: a flag nobody listed refuses a command that ran the day before, so the two are held to each other name by name) */
export const FLAG_SHAPES = Object.freeze({
  none: Object.freeze(('allow-https-downgrade ask-password auto-confirm check-first checksum delete-after delete-before delete-during delete-excluded disable-http-keep-alives disable-http2 dry-run '
    + 'error-on-no-transfer fast-list fix-case human-readable ignore-case ignore-case-sync ignore-checksum ignore-errors ignore-existing ignore-size ignore-times immutable inplace interactive links '
    + 'metadata no-check-certificate no-check-dest no-console no-gzip-encoding no-traverse no-unicode-normalization no-update-dir-modtime no-update-modtime progress progress-terminal-title quiet '
    + 'refresh-times server-side-across-configs size-only stats-one-line stats-one-line-date suffix-keep-extension track-renames update use-cookies use-json-log use-mmap use-server-modtime verbose '
    + 'copy-links drive-acknowledge-abuse drive-shared-with-me drive-skip-gdocs drive-use-trash s3-disable-checksum s3-no-check-bucket s3-no-head '
    + 'auto-filename create-empty-src-dirs delete-empty-src-dirs header-filename leave-root no-clobber print-filename rmdirs stdout unlink urls').split(' ')),
  one: Object.freeze(('backup-dir buffer-size bwlimit bwlimit-file ca-cert checkers client-cert client-key client-pass color compare-dest contimeout copy-dest cutoff-mode default-time dump exclude '
    + 'exclude-from expect-continue-timeout files-from files-from-raw filter filter-from fs-cache-expire-duration fs-cache-expire-interval header http-proxy include include-from kv-lock-time list-cutoff '
    + 'log-level low-level-retries max-age max-backlog max-buffer-memory max-connections max-delete max-delete-size max-depth max-duration max-size max-stats-groups max-transfer metadata-mapper min-age '
    + 'min-size modify-window multi-thread-chunk-size multi-thread-cutoff multi-thread-streams multi-thread-write-buffer-size name-transform order-by partial-suffix password-command retries '
    + 'retries-sleep stats stats-file-name-length stats-log-level stats-one-line-date-format stats-unit streaming-upload-cutoff suffix timeout tpslimit tpslimit-burst track-renames-strategy transfers '
    + 'user-agent exclude-if-present files-from0 hash-filter header-download header-upload '
    + 'drive-chunk-size drive-export-formats drive-import-formats dropbox-chunk-size local-encoding onedrive-chunk-size s3-acl s3-chunk-size s3-storage-class s3-upload-concurrency s3-upload-cutoff '
    + 'combined dest-after differ error expire match missing-on-dst missing-on-src').split(' ')),
  short: Object.freeze({ I: 'ignore-times', L: 'copy-links', M: 'metadata', P: 'progress', c: 'checksum', f: 'filter', i: 'interactive', l: 'links', n: 'dry-run', q: 'quiet', u: 'update', v: 'verbose' }),
});
/** read above, and NOT read past by `rclonePaths`: each names a file of the VibeSpace machine that nothing there judges, or changes what is written on it or under which name, or is refused before by its own name */
const REFUSED_BY_NAME = 'refused by name before any path is read', CERTIFICATE = 'names a file of the VibeSpace machine for the connection';
export const NOT_READ_PAST = Object.freeze({
  suffix: 'the replaced file is kept beside the new one, under a name the value makes', 'suffix-keep-extension': 'belongs to --suffix', 'partial-suffix': 'the value ends the name of the file being written',
  inplace: 'writes into the file itself, so through a link that stands at its name', links: 'a file of the storage becomes a link here, and the next one can land through it', metadata: 'sets the owner, the mode and the times the storage says',
  'header-filename': 'the file\'s name comes from the answer', urls: 'the file\'s names come from a list', 'local-encoding': 'changes how a name is written here',
  interactive: REFUSED_BY_NAME, dump: REFUSED_BY_NAME, 'http-proxy': REFUSED_BY_NAME, 'metadata-mapper': REFUSED_BY_NAME, 'password-command': REFUSED_BY_NAME,
  'ca-cert': CERTIFICATE, 'client-cert': CERTIFICATE, 'client-key': CERTIFICATE, 'client-pass': 'the word that opens such a file',
});
/** PURE — what the program lists and this file does not. `providers` = the parsed answer of `rclone config providers`, `flags` = the global names in `rclone help flags`.
 *  A flag is a kind's when it is one of that kind's settings by name; `gone` (here, and no longer in the program) is said, never a red. */
export function unread(providers, flags, { settings = SETTINGS, own = FLAGS_OF_NO_KIND } = {}) {
  const kinds = new Set(), out = { settings: [], flags: [], gone: [] };
  for (const p of providers) for (const o of p.Options || []) kinds.add((o.NoPrefix ? o.Name : `${p.Prefix || p.Name}-${o.Name}`).replace(/_/g, '-'));
  for (const [kind, names] of Object.entries(settings)) {
    const p = providers.find((x) => x.Name === kind), there = new Set(((p && p.Options) || []).map((o) => o.Name));
    if (!p) out.settings.push(`${kind} (no such kind)`);
    for (const n of there) if (!names.includes(n)) out.settings.push(`${kind}.${n}`);
    if (p) for (const n of names) if (!there.has(n)) out.gone.push(`${kind}.${n}`);
  }
  for (const f of new Set(flags)) if (!kinds.has(f) && !own.includes(f)) out.flags.push(`--${f}`);
  for (const f of own) if (!flags.includes(f)) out.gone.push(`--${f}`);
  return out;
}
