'use strict';
/**
 * B-af94: a mount's words BY CODE — the cloud rows (src/mounts.js), the pull rows and every machine-mount refusal
 * (src/machine-mounts.js, src/device-mount.js). ONE table: the hub fills it in English (the row's `error`, a route's
 * `error`, the journal, an older page) and sends the code + params beside the words; the page renders the same code
 * through t() in its own language (src/lib/sidebar-mounts.js mountErrorText / thrownText; the zh / ja rows in
 * src/lib/i18n-zh.js / i18n-ja.js — test-mount-error-words holds every template to a row in each). A code this table
 * does not hold is shown as the hub's English. Text a tool wrote (rclone's stderr, a log tail) rides in {detail}
 * untranslated — only our own sentence around it is worded.
 *
 * PURE: no node API — the browser bundles it (test-architecture EXCEPTIONS); its one require is the liveness verdicts'
 * own en / zh / ja table (src/mount-liveness.js, pure too), so a `liveness_<key>` code is worded from that table.
 */
const LIVENESS = require('./mount-liveness.js');

const i18nKey = (s) => s;   // a declared visible template (scripts/i18n-extract.mjs collects it)

const WORDS = Object.freeze({
  // ── pull mounts and machine-mount refusals (src/machine-mounts.js) ──
  // ── a HELD store (B-f276 family unit 1, lane bl-jobs): its file could not be read — every change refused by this code ──
  storage_unread: i18nKey('VibeSpace cannot read its storage list right now — nothing was changed. Try again in a few minutes (it reads it again by itself).'),
  tokens_unread: i18nKey('VibeSpace cannot read its folder links right now — nothing was changed. Try again in a few minutes (it reads them again by itself).'),
  mount_removed: i18nKey('this pull mount was removed while it was being mounted — nothing of it stays mounted'),
  machine_being_removed: i18nKey('this machine is being removed — no mount is added to it'),   // B-574d S-mounts follow (主开发 r12289 S1): a push or a pull pressed while that machine's removal runs
  push_may_remain: i18nKey('the machine was removed (or could not be read) while this folder was being pushed to it — the mount already made on it, at {mountpoint}, could not be taken off and may remain there (its access to VibeSpace is revoked: it reaches nothing); remove it on that machine if it is still there'),   // B-574d S-mounts second follow (主开发 r12394 M2 (iii)): a push refused at its record whose undo could not reach the machine
  sync_point_not_removed: i18nKey('saved — this mail storage’s old sync point is not removed yet (its folder is slow to answer), so it stays disconnected; press Connect once that folder answers'),   // item six (主开发 r12293 / r12393, line (5)): a reseeding edit, or a connect, past the writer's bound for the old cursor's removal
  storage_removed_meanwhile: i18nKey('this storage was removed (from another page) while the change was being saved — nothing more was done to it'),   // B-574d S-mounts follow (r12289 S2): an edit or a Drive sign-in whose storage was removed while its save landed
  device_unreachable: i18nKey('device unreachable — its daemon is not dialed in'),
  mount_door_unavailable: i18nKey('push mount not started: this hub could not open the mount’s own door — restart the hub, then try again'),   // B-7f0b r1317 (5)
  no_dav_path: i18nKey('no path for the remote to reach this instance — the device tunnel needs the machine daemon link; otherwise set agentd.publicUrl (Settings) or deploy with VIBESPACE_PUBLIC_URL'),
  rclone_install_device_failed: i18nKey('rclone install on the device failed: {detail}'),
  rclone_install_host_failed: i18nKey('rclone install on host failed: {detail}'),
  push_mount_timed_out: i18nKey('push mount timed out after {s}s — the device link may be stalled (machine asleep/offline?); wake the machine and retry'),
  pull_mount_timed_out: i18nKey('pull mount timed out after {s}s — the device link may be stalled (machine asleep/offline?); wake the machine and retry'),
  push_goes_on: i18nKey('this push is still running after {s}s (the device link may be stalled — is the machine asleep or offline?) — it goes on by itself: if it mounts, its row appears in the list; if it fails, nothing is added. Pushing this folder again is refused until it ends'),   // 主开发 r12412 (d): the press answered at its deadline, the act going on
  pull_goes_on: i18nKey('this mount is still being added after {s}s (the device link may be stalled — is the machine asleep or offline?) — it goes on by itself: its row appears in the list (if it is not there yet) and shows how it ends; if it fails before that, nothing is added. Adding this folder again is refused until it ends'),   // 主开发 r12412 (d): the press answered at its deadline, the act going on
  push_failed_late: i18nKey('the push of {folder} to {machine}, still running when its press was answered, has failed — nothing was added: {detail}'),   // 主开发 r12418 (a): an act whose press was answered «it goes on» failed after it, no record standing — the notice road
  push_failed_late_remains: i18nKey('the push of {folder} to {machine}, still running when its press was answered, has failed: {detail}'),   // 主开发 r12696 s2: the late failure whose own words say the mount MAY REMAIN (push_may_remain) — never also «nothing was added»
  pull_failed_late: i18nKey('adding the mount of {folder} from {machine}, still running when its press was answered, has failed — nothing was added: {detail}'),   // 主开发 r12418 (a): an act whose press was answered «it goes on» failed after it, no record standing — the notice road
  push_running: i18nKey('a push of this folder to this machine is still running — nothing new was started; its row appears in the list if it mounts'),   // 主开发 r12412 (d): a second press while the act of that machine, folder and direction still runs
  root_unread: i18nKey('root could not be read: {detail}'),   // 主开发 r12770 (c): a root read that threw, could not be started or ended with another code — its own words, by code
  root_unread_unknown: i18nKey('root could not be read just now: the hub\'s program starter did not answer — try again'),   // 主开发 r12770 (c): the starter's «unknown» — no verdict on the folder
  push_remount_running: i18nKey('a re-mount of this folder on this machine is still running — nothing new was started; its row appears in the list if it mounts'),   // 主开发 r12770 (e): a press while a RE-MOUNT of that folder runs (its undo, then its push) — never «a push»
  pull_remount_running: i18nKey('a re-mount of this folder from this machine is still running — nothing new was started; its row in the list shows how it ends'),   // 主开发 r12770 (e): a press while a RE-MOUNT of that pull row runs
  pull_running: i18nKey('a mount of this folder from this machine is still being added — nothing new was started; its row in the list shows how it ends'),   // 主开发 r12412 (d): a second press while the act of that machine, folder and direction still runs
  push_loop_own: i18nKey('this folder is the live mirror of {machine}\'s own {remotePath} — it already lives on that machine; open it there directly instead of mounting it back'),
  push_loop_other: i18nKey('this folder is the live mirror of {machine}\'s {remotePath} — sharing a mounted mirror loops through two mount chains; share a real folder on this instance instead'),
  folder_missing: i18nKey('folder does not exist on this instance: {path}'),
  folder_hung: i18nKey('folder is not responding (its backing mount/storage may be stalled): {path} — reconnect that storage first, or share a plain local folder'),
  folder_unreadable: i18nKey('folder is not readable: {path}'),
  net_use_failed: i18nKey('net use failed: {detail}'),
  no_mount_method: i18nKey('no mount method available on this machine'),
  push_device_silent: i18nKey('push mount not started: this machine did not answer just now — nothing was changed; try again in a moment'),   // B-1754 follow (r5828 (2)): a PAIRED machine whose link did not answer
  push_unconfirmed: i18nKey('no answer came after net use was asked on this machine — a drive may be mapped there, so its pass is kept; Unmount takes the pass back (a drive mapped there stays until it is removed on the machine)'),   // B-1754 follow (r5828 (2)): the link dropped after net use was asked
  push_drive_unknown: i18nKey('this hub was not told which drive net use mapped on this machine — Unmount takes the pass back; a drive mapped there stays until it is removed on the machine (net use)'),   // B-dfaf: a Windows push mount whose drive letter this hub was never told
  push_remount_lost: i18nKey('re-mount stopped after the old mount was removed, so its row is gone: {detail} — share the folder onto the machine again'),   // B-1754 follow (its read's M2): the machine stopped answering AFTER the undo
  // 主开发 r18809 B (lane bl-storage): a push mount that has its place on its machine is mounted again there; each of these leaves the record, its place and what waits in it
  push_still_used: i18nKey('not mounted again: the folder at {mountpoint} is still in use on that machine, so its old mount there did not end. Close what uses it there, then mount again. Files that wait to be uploaded stay there.'),
  push_not_known: i18nKey('not mounted again: that machine did not say whether the mount program at {mountpoint} has ended there. Try again in a moment. Files that wait to be uploaded stay there.'),
  push_again_running: i18nKey('not unmounted: this folder is being mounted again on that machine, and that has not ended yet. Unmount it once it has.'),
  unmount_running: i18nKey('this folder is being unmounted right now, so it was not mounted again'),
  push_port_taken: i18nKey('not mounted again: another program on that machine now uses port {port}, which this folder’s mount had there. Files that wait to be uploaded can go through that port alone; they stay there. End that program or restart that machine, then mount again.'),
  push_point_taken: i18nKey('not mounted: something else is mounted at {mountpoint} on that machine, and it was left as it is. It may be an earlier mount of this same folder. Unmount it there and try again, or mount this folder at another place.'),   // 主开发 r19271
  push_point_taken_again: i18nKey('not mounted again: something else is mounted at {mountpoint} on that machine now, and it was left as it is. Files that wait to be uploaded stay there. Unmount it there, then mount this folder again.'),   // …where a mount was to be mounted again (r19316)
  push_address_changed: i18nKey('not mounted again: that machine does not reach this VibeSpace at {address} now, the address this folder was mounted from, and files that wait there can be uploaded through that address alone. Try again once it is reached. If this VibeSpace has moved for good: unmount the folder here (the files stay in their folder there, and the question before it names that folder), then mount it again.'),
  push_again_silent: i18nKey('not mounted again: that machine did not answer just now. Files that wait to be uploaded stay there. Try again in a moment.'),
  push_kept_here: i18nKey('Files changed here that an upload from that machine would have replaced: {n}. Each is kept in {folder}, with “kept here” in its name, beside the one that came in.'),   // no refusal: a push row's line, and a notice (主开发 r19005)
  push_again_failed: i18nKey('not mounted again: {detail}. Its row and the files that wait there to be uploaded stay as they are.'),
  push_again_goes_on: i18nKey('mounting again still runs after {s}s (the device link may be stalled: is the machine asleep or offline?). It goes on by itself, and its row says how it ends.'),
  push_remount_goes_on: i18nKey('the old mount was removed and the re-mount is still running after {s}s (the device link may be stalled — is the machine asleep or offline?) — it goes on by itself: if it mounts, its row appears in the list; if it fails, nothing is added and its row stays gone (a page open then says so). Re-mounting or pushing this folder again is refused until it ends'),   // 主开发 r12696 M-R (3): a re-mount whose push answered «it goes on» AFTER its undo — never «stopped»: the old mount is gone, the new one runs on
  os_unknown: i18nKey('could not tell which system this machine runs — it did not answer (its link may be down); nothing was changed, try again in a moment'),   // B-1754 follow (r5828 (6)): uname did not answer — never «Windows» by default
  push_windows_needs_device: i18nKey('push mount not started: this Windows machine is reached over ssh alone — its mount hands the pass to the one command it starts there through that command’s environment, which only the device agent link carries; pair this machine with the device agent, then mount again'),   // B-1754 (3): net use takes the pass through cmd's env, which only the device road carries
  home_unresolved: i18nKey('could not resolve ~ on the machine — use an absolute path'),
  remote_path_relative: i18nKey('remotePath must be absolute (a folder ON the machine)'),
  machine_went_offline: i18nKey('the machine went offline while its folder was being mounted'),
  unknown_mount: i18nKey('unknown machine mount'),
  machine_offline_start: i18nKey('machine is offline — start its daemon first'),
  machine_not_listed: i18nKey('this machine is not in the machines list now — pair it again before mounting here, or unmount this mount'),   // r3813 (part one's words follow): a machine NOT LISTED is not «offline» — no daemon start helps
  mount_not_empty: i18nKey('this folder is not empty, so the machine’s folder cannot be mounted over it — move its files out, then press Remount now'),
  mount_not_let: i18nKey('this machine’s Hub automation did not let VibeSpace mount this folder by itself — press Remount now to mount it, or change that list (“Who can use it” on the machine’s row)'),   // row B-0577: nobody pressed
  folder_open_older: i18nKey('this machine’s device agent is an older one, so while this folder is mounted other accounts and programs on that machine can read it too — update the device agent there'),   // 主开发 r16131 (b): a MOUNTED pull's row, its machine's agent of before the folder's secret
  folder_refused: i18nKey('this machine refuses what the mount asks for, so its files cannot be read here — the folder is mounted again by itself; if this stays, unmount it and mount it again'),   // …its mount program answered 401
  mount_point_releasing: i18nKey('a pull just removed from this folder is still being let go — it is tried again by itself'),
  mount_point_unchecked: i18nKey('this folder could not be checked yet (it did not answer) — it is tried again by itself'),
  mount_point_add_unchecked: i18nKey('this folder did not answer when checked — nothing was added; try again, or pick another folder'),
  // ── the machine registry, on the mount roads (src/hosts.js) ──
  host_not_found: i18nKey('host not found'),
  device_link_slow: i18nKey('device link not responding within {s}s — it may be flapping; reconnection keeps retrying in the background, try again shortly'),
  // B-2ca0's two jump-host refusals (jumpArgsOf) run on every ssh road — a machine-mount's too; found by their words
  jump_host_form: i18nKey('"{name}": its jump host is not one [user@]host[:port] — add the machine again'),
  jump_target_chars: i18nKey('"{name}": a machine behind a jump host has an address of plain host characters — add the machine again'),
  // ── the device side of a pull (src/device-mount.js) ──
  unmount_hung: i18nKey('could not release the folder {mountpoint} — its unmount did not answer in {s} s'),
  serve_folder_failed: i18nKey('device serve-folder failed: {detail}'),
  // …and the few of its codes a person can act on (主开发 r16721), each with the path as it was asked
  serve_folder_missing: i18nKey('there is no folder {path} on that machine'),
  serve_folder_not_dir: i18nKey('{path} on that machine is not a folder'),
  serve_folder_denied: i18nKey('the account the device agent runs under may not open {path} on that machine'),
  serve_folder_loops: i18nKey('the links on the way to {path} on that machine lead round in a circle'),
  serve_folder_name: i18nKey('{path} on that machine leads to a folder whose full path holds a name that is no valid text (UTF-8), so it cannot be mounted — rename it there'),
  webdav_mount_exited: i18nKey('rclone webdav mount exited: {detail}'),
  webdav_mount_not_up: i18nKey('rclone webdav mount did not come up: {detail}'),
  // ── cloud storage rows (src/mounts.js) ──
  unmount_threw: i18nKey('Did not disconnect — {why}; try again in a moment'),   // B-323e follow (lane bl-machines-b, 主开发 r1890 (1)): a person's Disconnect whose road threw before it detached
  unmount_unconfirmed: i18nKey('Disconnected, but could not confirm its process ended — {why}'),   // …and one that threw after it detached
  mount_cant_tell: i18nKey('could not tell whether this storage’s previous connection still runs (a process did not answer) — it is tried again by itself'),
  s3_access_denied: i18nKey('the credential can’t access “{target}” (AccessDenied) — check the bucket name (S3 buckets are lowercase letters/digits/hyphens) and the token’s bucket scope'),
  s3_sts_proxy: i18nKey('endpoint proxy rewrites signed headers (Cloudflare?) — temporary-credential (STS) shares do not work through it with this rclone; a service-account share or an un-proxied endpoint is needed'),
  start_hung: i18nKey('rclone made no progress for {s} s and never mounted — stopped it; will retry'),
  start_ceiling: i18nKey('still not mounted after {min} min of starting — stopped it; will retry'),
  start_sign_in_over: i18nKey('the sign-in has expired or been revoked — re-authorize to fix'),   // 主开发 r16005 / r16059 (lane bl-storage): a start that did not come up, its own log naming the refused sign-in — nobody tries it again by itself, the row offers Re-authorize; {said} = that line of the program's, drawn under the sentence
  start_exited: i18nKey('rclone exited before mounting'),
  start_not_asked: i18nKey('Could not start the storage’s connection — VibeSpace’s own helper did not start; it is tried again by itself'),   // B-323e line 385's small follow (lane bl-machines-b, r2259 (2)): its starter never ran — nothing was started
  start_data_away: i18nKey('Not started: the drive that holds VibeSpace’s data does not answer. It is started by itself once the drive answers.'),   // 主开发 r18809 (lane bl-storage): asked before a start reads anything there, and the log's own opening
  start_log_refused: i18nKey('Not started: the file for its log could not be opened ({why}). It is tried again by itself.'),
  start_lost_wait: i18nKey('Waiting for an earlier start of this storage that may still run — up to {min} min, then it connects again by itself'),   // B-323e follow (lane bl-machines-b)
  start_unanswered: i18nKey('Could not tell whether the storage’s connection started — VibeSpace got no answer; it is tried again by itself'),   // B-323e (lane bl-machines-b)
  cache_carry_unfinished: i18nKey('Not connected yet: files waiting to be uploaded are being moved to this connection, and that did not finish. Nothing was removed; it is tried again by itself.'),   // r15248 B (2) (lane bl-storage): a carry of the last start's cache folder that did not finish — nothing starts over it
  share_expired: i18nKey('connected but access denied — this share credential has expired'),
  share_revoked: i18nKey('connected but access denied — the share may have been revoked or its credentials changed'),
  oauth_dead: i18nKey('connected but the sign-in has expired or been revoked — listings come from cache while every file read fails; re-authorize to fix'),
  oauth_dead_token: i18nKey('connected but the sign-in has expired or been revoked — listings come from cache while every file read fails; in Edit, replace the token to fix'),   // 主开发 r16295 (lane bl-storage): the same on a row without Re-authorize (offersReauth): a custom record keeps its sign-in as the token among its settings
  google_client_refused: i18nKey('Google no longer accepts this client — every new read and upload fails. In Edit, check the OAuth client or choose another, then sign in again.'),   // 主开发 r15278 (lane bl-storage): Google's deleted_client / invalid_client — a new sign-in with the same client goes round in a circle
  list_failed: i18nKey('connected but the folder couldn’t be listed — the server may be busy or temporarily unreachable'),
  reads_rejected: i18nKey('connected but file downloads are rejected while listings work — disconnect and reconnect the mount to pick up the updated rclone; if it persists, check the account'),
  reconnecting: i18nKey('storage disconnected — auto-reconnecting (attempt {n})…'),
  cephfs_failed: i18nKey('CephFS mount failed: {detail}'),
  credential_expired: i18nKey('credential expired'),
  root_denied: i18nKey('This token can’t list the account root (it’s bucket-scoped) — add a submount with a specific bucket under it.'),
  storage_not_connected: i18nKey('the storage did not connect'),
  mp_no_permission: i18nKey('No permission to create the mount point {mp} — pick a writable location, or create it yourself first: sudo mkdir -p \'{mp}\' && sudo chown {owner} \'{mp}\''),
  mp_unanswered: i18nKey('The mount point {mp} could not be checked — VibeSpace did not get an answer in time; try again in a moment'),   // B-323e (its mount half): the starter's no answer is no verdict
  mp_move_unanswered: i18nKey('Files written while the storage was disconnected may have been moved from {mp} to {dest} — VibeSpace got no answer; look in {dest}'),   // B-323e follow (r1284 (2))
  mp_not_writable: i18nKey('The mount point {mp} exists but is not writable by VibeSpace — fix ownership: sudo chown {owner} \'{mp}\''),
  mp_not_empty: i18nKey('The mount point {mp} is not empty ({names}) — these were written while the storage was disconnected; move them away, then reconnect'),   // the release's words, byte for byte (主开发 09:24Z: a sentence a person reads is not changed for a test — test-bundle-globals is taught instead)
  mp_not_recreated: i18nKey('Moved stranded files to {dest} but could not recreate the mount point {mp}: {detail}'),
  mp_remake_unanswered: i18nKey('Moved stranded files to {dest}, but VibeSpace got no answer while recreating the mount point {mp} — try again in a moment'),   // B-323e (lane bl-machines-b)
  mp_unreadable: i18nKey('The mount point {mp} could not be read — files written there while the storage was disconnected could be hidden by the mount; check the folder'),   // B-323e (lane bl-machines-b)
  self_mount: i18nKey('this share was minted by this same VibeSpace (self-mount deadlocks the server) — open the shared folder directly instead'),
  // ── a provider's own pre-flight (src/mounts.js _resolveOneDriveDrive) ──
  onedrive_token_unreadable: i18nKey('OneDrive token unreadable — re-run the sign-in'),
  onedrive_token_expired: i18nKey('OneDrive token expired before the drive could be resolved — sign in again ("Re-authorize OneDrive…" in the edit dialog)'),
  onedrive_lookup_failed: i18nKey('OneDrive drive lookup failed (HTTP {status})'),
  onedrive_no_drive: i18nKey('OneDrive drive lookup returned no drive id'),
  // ── the cloud mount DIALOG's refusals (src/mounts.js add / edit / import / children / remove / share, each provider's create()):
  //    found BY THEIR WORDS (codeOfWords) — the producers keep their sentences (test-mount-error-words holds them verbatim there) ──
  token_json_authorize: i18nKey("token must be the JSON printed by rclone authorize"),
  token_required_drive: i18nKey("token required (run: rclone authorize \"drive\")"),
  token_json_gmail: i18nKey("gmail token must be the JSON from the guided flow"),
  token_required_connect: i18nKey("token required — use \"Connect {provider}\" (guided sign-in)"),
  rclone_type_required: i18nKey("rclone backend type required (e.g. dropbox, b2, azureblob)"),
  one_param_required: i18nKey("at least one parameter required"),
  remote_path_required: i18nKey("remote path required (e.g. bucket-name or bucket/prefix)"),
  not_oauth: i18nKey("Not an OAuth cloud connection"),
  bucket_required: i18nKey("bucket required"),
  key_or_pass_required: i18nKey("keyPath or pass required"),
  keypath_absolute: i18nKey("keyPath must be absolute"),
  self_mount_link: i18nKey("This share link was minted by THIS VibeSpace — mounting your own share back onto yourself deadlocks the server. Open the shared folder directly instead."),
  user_or_bearer_required: i18nKey("user/pass or bearerToken required"),
  s3_fields_required: i18nKey("endpoint, bucket and accessKey required"),
  secret_key_required: i18nKey("secretKey required"),
  rclone_binary_failed: i18nKey("installed binary failed to run"),
  name_required: i18nKey("name required"),
  name_taken: i18nKey("A mount with that name exists"),
  custom_path_absolute: i18nKey("Custom path must be absolute"),
  submount_no_nest: i18nKey("Submounts can't nest — add it under the top-level connection"),
  child_no_convert: i18nKey("A mount point under a credential can't be converted"),
  provisioned_no_convert: i18nKey("Deployment-provisioned storage can't be converted"),
  remove_children_first: i18nKey("Remove its mount points first"),
  provisioned_no_delete: i18nKey("This storage is provisioned by your deployment and can't be deleted here — you can rename or edit it, and Unmount disconnects it."),
  credential_has_children: i18nKey("This credential still has mount points under it — remove those first."),
  share_blocks_rename: i18nKey("A shared link points into this mount — revoke it before renaming (the share path would break)."),
  provisioned_no_edit: i18nKey("This storage is provisioned by your deployment — its connection settings can't be edited here (name and mount point can)."),
  mount_not_found: i18nKey("mount not found"),
  not_share_link: i18nKey("Not a VibeSpace share link"),
  not_drive_record: i18nKey("not a Google Drive record"),
  token_required: i18nKey("token required"),
  not_gmail_record: i18nKey("not a Gmail record"),
  client_preset_or_custom: i18nKey("client must name a preset (\"\" = built-in) or a custom id + secret"),
  client_switch_drive_only: i18nKey("Switching the OAuth client with a new sign-in is only for Google Drive records"),
  custom_client_secret: i18nKey("A custom OAuth client needs its client secret too"),
  no_auth_in_progress: i18nKey("no authorization in progress"),
  paste_full_url: i18nKey("paste the full URL from the browser address bar"),
  url_no_code: i18nKey("that URL has no ?code= — paste the address the browser showed AFTER approving"),
  no_share_links: i18nKey("This connection can’t create share links (only your own S3 storage can)."),
  no_ceph_share: i18nKey("Direct CephFS sharing is not available for this storage."),
  bad_ceph_link: i18nKey("malformed cephmount link"),
  share_not_found: i18nKey("share not found"),
  sts_no_credentials: i18nKey("STS response missing credentials"),
  field_required: i18nKey("{field} required"),
  unknown_cloud: i18nKey("unknown cloud provider: {backend}"),
  unknown_mount_type: i18nKey("unknown mount type: {type}"),
  type_no_children: i18nKey("credentials of type \"{type}\" don't support mount points yet"),
  share_link_missing: i18nKey("Share link is missing {field}"),
  mc_no_credential: i18nKey("mc returned no credential: {detail}"),
  sts_failed: i18nKey("STS AssumeRole failed: {detail}"),
  // its read: the Gmail sign-in, the Drive paste-back and picker, the rclone install, the Ceph share's mint, a share's root (src/gmail-sync.js, src/webdav.js)
  gmail_needs_client: i18nKey("Gmail needs an OAuth client — pick a preset or provide a custom client id/secret (there is no built-in fallback client for Gmail)"),
  auth_state_mismatch: i18nKey("state mismatch — restart the flow"),
  auth_no_code: i18nKey("no code in that URL"),
  token_refresh_failed_gmail: i18nKey("token refresh failed: {detail} — re-authorize this Gmail mount"),
  token_refresh_failed: i18nKey("token refresh failed: {detail}"),
  rclone_download_failed: i18nKey("download failed: {detail}"),
  rclone_unzip_failed: i18nKey("unzip failed: {detail}"),
  rclone_unexpected_output: i18nKey("unexpected rclone output"),
  auth_forward_failed: i18nKey("forward failed: {detail}"),
  rclone_no_token: i18nKey("rclone did not return a token: {detail}"),
  // B-4893: rclone answers a sign-in only at its own fixed port, and that number was not open — who has it, said as read
  sign_in_port_connection: i18nKey('the sign-in did not start: its program waits for the answer at port {port} of the machine VibeSpace runs on, and a connection of another process there (to {peer}) has that number just now. Press the button again in a minute; if it stays so, close the program that holds the connection. The install notes say how to keep that number free'),
  sign_in_port_ending: i18nKey('the sign-in did not start: its program waits for the answer at port {port} of the machine VibeSpace runs on, and a connection that has just ended keeps that number for up to a minute. Press the button again in a minute'),
  sign_in_port_listening: i18nKey('the sign-in did not start: its program waits for the answer at port {port} of the machine VibeSpace runs on, and another program already waits there — a sign-in started in a terminal, or another VibeSpace on that machine. Finish or end it, then press the button again'),
  sign_in_port_taken: i18nKey('the sign-in did not start: its program waits for the answer at port {port} of the machine VibeSpace runs on, and that number is in use there. Press the button again in a minute; if it stays so, a program on that machine holds it'),
  sign_in_kind_refused: i18nKey("a storage sign-in starts only for the kinds that sign in here — “{backend}” is none of them; nothing was started"),   // B-e23d r14358 (A): the start's closed check
  mint_service_failed: i18nKey("mint service {status}"),
  share_root_absolute: i18nKey("root must be an absolute path"),
  share_root_missing: i18nKey("root does not exist"),
  share_root_not_dir: i18nKey("root must be a directory"),
});

/** The two composed codes' parts (a folder another pull record uses — B-844b / B-6c4f): {who} is worded first */
const PARTS = Object.freeze({
  who_machine: i18nKey('“{machine}”’s {remotePath}'),
  who_removed: i18nKey('a removed machine’s {remotePath}'),
  same_held: i18nKey('this folder is also the mount point of {who} — remove one of the two rows'),
  same: i18nKey('this folder is already the mount point of {who} — pick another folder (one folder holds one machine’s folder)'),
  same_removed: i18nKey('this folder is already the mount point of {who} — remove that row in Mounts, or pick another folder'),
  inside_held: i18nKey('this folder is inside {mountpoint}, the mount point of {who} — unmounting one would take the other with it; remove one of the two rows'),
  inside: i18nKey('this folder is inside {mountpoint}, the mount point of {who} — unmounting one would take the other with it; pick a folder outside it'),
  over_held: i18nKey('this folder holds {mountpoint}, the mount point of {who} — unmounting one would take the other with it; remove one of the two rows'),
  over: i18nKey('this folder holds {mountpoint}, the mount point of {who} — unmounting one would take the other with it; pick a folder outside it'),
});
const COMPOSED = Object.freeze(['mount_point_in_use', 'mount_point_nested']);
const LIVE = 'liveness_';

const CODE_RE = /^[a-z][a-z0-9_]*$/;
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));
const EN = (s, p) => fill(s, p);

/** Is `code` one this table words? */
function known(code) {
  if (typeof code !== 'string') return false;
  // a liveness verdict's key keeps the verdict table's own spelling (`wedgedRetry`) — asked BEFORE the lower-snake rule (its read)
  if (code.startsWith(LIVE) && /^[A-Za-z][A-Za-z0-9]*$/.test(code.slice(LIVE.length))) return Object.prototype.hasOwnProperty.call(LIVENESS.WORDS, code.slice(LIVE.length));
  if (!CODE_RE.test(code)) return false;
  return Object.prototype.hasOwnProperty.call(WORDS, code) || COMPOSED.includes(code);
}

/** The words of `code` + `params` in the language `t` speaks (t(template, params) — the page's own; default English) —
 *  a `liveness_<key>` code in `lang` from the verdicts' table. → the words, or null for a code this table does not word. */
function wordsFor(code, params, { t = EN, lang = 'en', clock = null } = {}) {
  if (!known(code)) return null;
  const p = params && typeof params === 'object' ? params : {};
  if (code.startsWith(LIVE) && !Object.prototype.hasOwnProperty.call(WORDS, code)) return LIVENESS.wordsFor(code.slice(LIVE.length), lang || 'en', p, { clock });
  if (code === 'mount_point_in_use' || code === 'mount_point_nested') {
    const who = p.removed ? t(PARTS.who_removed, { remotePath: p.remotePath || '' }) : t(PARTS.who_machine, { machine: p.machine || '?', remotePath: p.remotePath || '' });   // 主开发 09:24Z: a missing machine name keeps the release's «?»
    const part = code === 'mount_point_in_use' ? (p.held ? 'same_held' : p.removed ? 'same_removed' : 'same') : (p.kind === 'over' ? 'over' : 'inside') + (p.held ? '_held' : '');
    return t(PARTS[part], { who, mountpoint: p.mountpoint || '' });
  }
  // B-1754's cure round (its read's S4): the loss after a re-mount's undo words its own cause in the reader's language (detailCode)
  if (code === 'push_remount_lost' && p.detailCode && known(p.detailCode) && p.detailCode !== code) return t(WORDS[code], { ...p, detail: wordsFor(p.detailCode, p.detailParams || {}, { t, lang }) || p.detail || '' });
  return t(WORDS[code], p);
}

/** A sentence of ours BY ITS WORDS — words that are exactly one template (its holes filled) are worded by that code: a row the
 *  hub set where it had no code at hand, a sentence of a shared module whose error contract is not ours to change (src/hosts.js:
 *  «host not found», the slow device link — other roads branch on their own codes). → { code, params } (the holes' text), or null. */
const BY_WORDS = new Map(Object.entries(WORDS).filter(([, s]) => !/\{\w+\}/.test(s)).map(([k, s]) => [s, k]));
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// a hole read back by its NAME's shape (its read): a field / type / backend is one word — `{field} required` never swallows a tool's
// «…: password required» tail —, a status / count is digits, a provider carries no quote; anything else is any text
const HOLE = Object.freeze({ field: '([A-Za-z][\\w.-]*)', type: '([A-Za-z][\\w.-]*)', backend: '([A-Za-z][\\w.-]*)', status: '(\\d+)', s: '(\\d+)', n: '(\\d+)', N: '(\\d+)', min: '(\\d+)', provider: '([^"\\n]+?)' });
const SHAPES = Object.entries(WORDS).filter(([, s]) => /\{\w+\}/.test(s)).map(([code, s]) => {
  const names = [];
  const body = s.split(/(\{\w+\})/).map((part) => { const m = /^\{(\w+)\}$/.exec(part); if (!m) return esc(part); const i = names.indexOf(m[1]); if (i >= 0) return '\\' + (i + 1); names.push(m[1]); return HOLE[m[1]] || '([\\s\\S]*?)'; }).join('');
  return { code, names, re: new RegExp('^' + body + '$') };
});
function codeOfWords(words) {
  if (words == null) return null;
  const w = String(words), k = BY_WORDS.get(w);
  if (k) return { code: k, params: {} };
  for (const { code, names, re } of SHAPES) { const m = re.exec(w); if (m) return { code, params: Object.fromEntries(names.map((n, i) => [n, m[i + 1]])) }; }
  return null;
}

/** A refusal: an Error whose message is the English words, carrying its code + params (a route's answer — errorBody) */
function refusal(code, params = {}) {
  return Object.assign(new Error(wordsFor(code, params) || code), { code, params });
}

/** 主开发 r16721: a device whose folder server failed answers a code and the path as it was asked («ENOENT: /srv/x»), and an older agent the system's own words behind the
 *  code, or «not a directory» alone. Worded by the code where it is one a person can act on; any other keeps the answer's words; an error that says no such code (a link that is gone) stays itself */
const SERVE_CODES = Object.freeze({ ENOENT: 'serve_folder_missing', ENOTDIR: 'serve_folder_not_dir', EACCES: 'serve_folder_denied', EPERM: 'serve_folder_denied', ELOOP: 'serve_folder_loops', EILSEQ: 'serve_folder_name' });
function serveRefusal(e, path) {
  const words = String((e && e.message) || ''), said = !e || e.code ? null : words === 'not a directory' ? 'ENOTDIR' : (/^(E[A-Z0-9]{2,15}): /.exec(words) || [])[1];
  if (!said) return e;
  const code = Object.prototype.hasOwnProperty.call(SERVE_CODES, said) ? SERVE_CODES[said] : null;
  return code ? refusal(code, { path: String(path) }) : refusal('serve_folder_failed', { detail: words.slice(0, 300) });
}

/** A route's answer for a thrown error: its words, and the code + params when the code is a worded one (never a system
 *  code like ENOENT — the page would show the English anyway, and an unknown code is no promise). */
function errorBody(e) {
  const error = String((e && e.message) || e || 'failed');
  if (e && known(e.code)) return { error, code: e.code, params: e.params && typeof e.params === 'object' ? e.params : {} };
  if (e && e.code === 'not-durable') return { ...(e.owed ? { success: true, kept: true } : {}), error, code: e.code };   // (`owed`, src/mounts.js _notDurable: the change stands in memory and is owed to the disk; the door puts what it made beside it)
  const k = codeOfWords(error);   // a sentence of ours thrown with no code (src/hosts.js's «host not found», the slow link) — found by its words
  return k ? { error, code: k.code, params: k.params } : { error };
}

/** 主开发 r16266: does a storage's ROW offer «Re-authorize …»? Its provider's `client.driveReauth` cell (src/mount-providers/: true, or the one rclone backend of a
 *  raw record that it covers) against the record. ONE test for the page's button (src/lib/sidebar-mounts.js) and for the hub (src/mounts.js), whose sentence
 *  must not name a button that is not on the row */
const offersReauth = (cell, m) => !!cell && (cell === true || (!!m && m.rcloneType === cell.rcloneType));

module.exports = { WORDS, PARTS, COMPOSED, LIVE, CODE_RE, known, wordsFor, codeOfWords, refusal, serveRefusal, errorBody, fill, offersReauth };
