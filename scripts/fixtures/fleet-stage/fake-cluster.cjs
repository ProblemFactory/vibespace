'use strict';
// THE FAKE helm AND kubectl of scripts/test-fleet-stage.mjs and scripts/test-fleet-accept.mjs (row B-079b K5's runners, R1): ONE made-up fleet in a state file beside
// this file (the suite copies it into its scratch root, the two programs into `bin/` there), every call logged (the program, its argument array, its environment's NAMES — never a value). No network,
// no cluster: the owner's commands run against this only. Made-up names throughout.
// THE TOOL's MEASURED FACTS, modelled so a leg can bite (主开发 r7262 (3), r7313): `helm list` hides every release that is not
// deployed or failed unless its status is asked by name or --all (helm 3; `helm4: true` models helm 4: every status by default,
// and NO --all flag), and caps its rows (--max, default 256 — `listCap` plants a smaller default) from --offset; the override
// Secret is rendered WITH the seed it was handed (a leak of a manifest would show it); a Secret the release does not render
// (the chart's operations-log Secret) is named by the template when `opslog.enabled`; the home claim is named by the template
// and rendered as a document only without `storage.existingClaim`, as the chart does.
const fs = require('fs');
const path = require('path');

module.exports = function fake(prog, argv) {
  const root = __dirname, stateFile = path.join(root, 'state.json');   // the suite copies this file into its scratch root, the programs into bin/ beside it
  const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  // 主开发 r15308 (3): `then` ({ file, set } or { set }): this world answers as `set` says from the moment that file stands; without a file, from the read after the one that
  // follows a replaced Secret (the open's own read back is answered). So a wrapped command ends well, and what is read AFTER it has another answer
  if (state.then && (state.then.file ? fs.existsSync(state.then.file) : state.replaced > 1)) Object.assign(state, state.then.set);
  // 主开发 r7771: THE TREE's NAMES (the chart's Deployment prefix, pod label and annotation; the service's Deployment; the fence's
  // names), read by the suite from the chart and the manifests and planted here — the stand-in never takes a shape from the module
  // it tests, so a runner that names another object than the tree does meets «not found», never its own echo
  const N = state.names || {}, userOfDep = (d) => (String(d).startsWith(N.prefix) ? String(d).slice(N.prefix.length) : null);
  const USERS = state.usersNs || 'fleet-users';   // 主开发 r8642 (4): the users' namespace of THIS world (the kit's runs in a TEST namespace of its own)
  fs.appendFileSync(path.join(root, 'acts.jsonl'), JSON.stringify({ prog, argv, env: Object.keys(process.env).sort() }) + '\n');
  const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
  const say = (t) => process.stdout.write(t);
  // `chatty`: a client prints its tries and its warnings above the line that says the error (主开发 r15163 (d))
  const fail = (t, code = 1) => { process.stderr.write((state.chatty ? 'E1222 04:00:00.000000 17 memcache.go:265] a try that failed\nWarning: a made-up warning\n'.repeat(4) : '') + t + '\n'); process.exit(code); };
  const sleep = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
  const flag = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };
  if (state.hang && state.hang[prog] && argv[0] === state.hang[prog]) sleep(30);
  if (state.ignoreTerm && state.ignoreTerm[prog] && argv[0] === state.ignoreTerm[prog]) {   // a child that IGNORES the first end
    process.on('SIGTERM', () => {}); sleep(state.ignoreTermSeconds || 12);
    fs.writeFileSync(path.join(root, 'ignored.done'), 'it ran to its end\n'); fail('the fake ran to its end');
  }
  if (state.beforeServer && prog === 'kubectl') fail('getting credentials: exec: executable file not found in $PATH');
  const relOfUser = (u) => Object.values(state.releases).find((r) => (r.values || {}).user === u);   // a release of another chart may hold no values at all (`values: null`: the tool prints null)

  if (prog === 'helm') {
    if (argv[0] === 'list' && argv[1] === '--help') return say(['This command lists all of the releases for a specified namespace.', ...['--deployed', '--failed', '--pending', '--superseded', '--uninstalling', '--uninstalled', '--max', '--offset', '--output'].filter((f) => f !== state.helpLacks).map((f) => `      ${f}   (made-up help)`)].join('\n') + '\n');   // K7: the tool's own list help
    if (argv[0] === 'list' && state.failList) fail('Error: Kubernetes cluster unreachable: the server did not answer');   // the list of the releases is not read
    if (argv[0] === 'list') {
      const all = argv.includes('--all') || argv.includes('-a');
      if (all && state.helm4) fail('Error: unknown flag: --all');
      const BY = { '--deployed': ['deployed'], '--failed': ['failed'], '--pending': ['pending-install', 'pending-upgrade', 'pending-rollback'], '--superseded': ['superseded'], '--uninstalling': ['uninstalling'], '--uninstalled': ['uninstalled'] };
      const asked = Object.keys(BY).filter((f) => argv.includes(f)).flatMap((f) => BY[f]);
      // helm 3's --all is every status BUT «unknown» (pkg/action/list.go at v3.17.0: ListAll leaves ListUnknown out); helm 4's own
      // default is every status, «unknown» included; no status flag asks for «unknown»
      const ALL3 = ['deployed', 'failed', 'pending-install', 'pending-upgrade', 'pending-rollback', 'superseded', 'uninstalling', 'uninstalled'];
      const shown = all ? ALL3 : asked.length ? asked : state.helm4 ? null : ['deployed', 'failed'];
      const max = flag('--max') !== undefined ? Number(flag('--max')) : (state.listCap || 256), off = Number(flag('--offset') || 0);
      const rows = Object.entries(state.releases).sort(([a], [b]) => a.localeCompare(b)).filter(([, r]) => !shown || shown.includes(r.status));
      return say(JSON.stringify(rows.slice(off, max > 0 ? off + max : undefined).map(([name, r]) => ({ name, namespace: USERS, status: r.status, chart: 'vibespace-user-0.2.0' }))));
    }
    if (argv[0] === 'get' && argv[1] === 'values') {
      if ([].concat(state.failValues || []).includes(argv[2])) fail('Error: Kubernetes cluster unreachable: the server did not answer');   // a read that FAILED (not «no values»)
      const r = state.releases[argv[2]]; return r ? say(JSON.stringify(r.values)) : fail('Error: release: not found');
    }
    if (argv[0] === 'get' && argv[1] === 'manifest') {
      if ([].concat(state.failManifest || []).includes(argv[2])) fail('Error: Kubernetes cluster unreachable: the server did not answer');
      const r = state.releases[argv[2]]; return r ? say(render(r.values, N)) : fail('Error: release: not found');
    }
    if (argv[0] === 'upgrade') {
      const r = state.releases[argv[1]]; if (!r) fail('Error: release not found');
      const values = JSON.parse(JSON.stringify(r.values));
      for (let i = 0; i < argv.length; i++) if (argv[i] === '--set') { const [k, ...v] = argv[i + 1].split('='); setPath(values, k, v.join('=')); }
      const f = flag('-f');
      if (f) {
        const st = fs.statSync(f), dst = fs.statSync(path.dirname(f));
        fs.appendFileSync(path.join(root, 'files.jsonl'), JSON.stringify({ file: f, mode: (st.mode & 0o777).toString(8), dirMode: (dst.mode & 0o777).toString(8) }) + '\n');
        const handed = JSON.parse(fs.readFileSync(f, 'utf8'));
        if (handed.podRelease && handed.podRelease.key) fs.appendFileSync(path.join(root, 'seen-keys.txt'), handed.podRelease.key + '\n');   // every seed handed, so a leg can look for it in any output
        Object.assign(values, handed);
      }
      if (argv.includes('--dry-run=server')) {
        if (state.slowDry) { fs.writeFileSync(path.join(root, 'inflight-dry'), argv[1]); sleep(state.slowDry); }
        if (state.holdDry) { fs.writeFileSync(path.join(root, 'inflight-dry'), argv[1]); for (let i = 0; i < 600 && !fs.existsSync(path.join(root, 'go')); i++) sleep(0.1); }   // held until the suite has done its part (an order, no clock)
        return say(JSON.stringify({ name: argv[1], manifest: render(values, N), config: values }));
      }
      if (state.slow) { fs.writeFileSync(path.join(root, 'inflight'), argv[1]); sleep(state.slow); }
      // THE TOOL's RECORD AND THE LIVE OBJECT ARE TWO THINGS (r7262 (3)): the new revision is STORED first (pending), applied after
      const liveImage = (r.values.image || {}).tag;   // the live template's image, before the record moves
      (r.history = r.history || []).push({ revision: r.revision, status: r.status, values: r.values });
      r.values = values; r.revision = (r.revision || 1) + 1; r.status = 'pending-upgrade'; save();
      if (state.cutAfterStore === argv[1]) fail('Error: UPGRADE FAILED: context canceled');                       // cut: stored, never applied
      if (state.refuseUpgrade === argv[1]) { r.status = 'failed'; save(); fail('Error: UPGRADE FAILED: the server refused the change'); }   // refused: a FAILED revision left
      r.status = 'deployed';
      if (state.silentDrop === argv[1]) { save(); return say('Release "' + argv[1] + '" has been upgraded.\n'); }    // taken, the fields dropped: the live object never moves
      // the patch lands on the LIVE object: the template changes when the live one's built-for id or image differs from the new
      const d = r.deployment, newGen = String((values.podUpdate || {}).generation || ''), hold = values.rollout && values.rollout.hold === true;
      const tplChanged = d.spec.template.metadata.annotations[N.builtFor] !== newGen || liveImage !== (values.image || {}).tag;
      d.metadata.generation += 1; d.status.observedGeneration = d.metadata.generation; d.spec.paused = hold;
      d.spec.template.metadata.annotations[N.builtFor] = newGen;
      if (tplChanged) { if (hold) d.status.updatedReplicas = 0; else rollOut(state, values.user, r); }
      save(); return say('Release "' + argv[1] + '" has been upgraded.\n');
    }
    fail('the fake helm knows no ' + argv.join(' '));
  }
  if (prog === 'kubectl') {
    const ns = flag('-n');
    // R2 (the open, the close, the by-hand verbs): the service's standing objects in `state.standing` — the fence, the service,
    // ConfigMaps, the access rule and its binding, the presets Secret — and the proofs as the service's identity, each refusal in
    // ITS OWN words: the impersonation («cannot impersonate»), the access rule (the identity named), the fence (the policy named)
    const sd = state.standing || (state.standing = { policy: false, policyBinding: false, service: null, configmaps: {}, roles: {}, bindings: {}, secrets: {} });   // nothing stands unless a leg plants it (R1's worlds: the fence and the service absent)
    // K7: a proof AS A TOKEN — the identity the fake minted that token for (its kubeconfig file read); the owner's own user copied
    // into it would be a LEAK, marked for the suite
    const kcFile = (argv.find((x) => x.startsWith('--kubeconfig=')) || '').slice(13);
    const tokenAs = kcFile ? (() => { try { const t = fs.readFileSync(kcFile, 'utf8'); if (state.ownerToken && t.includes(state.ownerToken)) { state.ownerLeaked = true; save(); } const c = JSON.parse(t); return (state.tokens || {})[c.users[0].user.token] || 'system:anonymous'; } catch { return 'system:anonymous'; } })() : '';
    const asFlag = (argv.find((x) => x.startsWith('--as=')) || '').slice(5), as = asFlag || tokenAs;
    const stdin = () => JSON.parse(fs.readFileSync(0, 'utf8'));
    const OTHERS = (it) => ({ ...it, metadata: { ...it.metadata, annotations: {} }, spec: { ...it.spec, ingress: [] } });   // `netRace`: another hand's object of the same name
    const key = (n) => `${ns}/${n}`;
    if (asFlag && state.refuseImpersonate) fail(`Error from server (Forbidden): serviceaccounts "releaser" is forbidden: User "made-up-owner" cannot impersonate resource "serviceaccounts" in API group "" in the namespace "rollout-system"`);
    // 主开发 r15290 (3): WHAT THE SERVER IS ASKED, one line a request (asked.jsonl): the client may send more than one for one command
    const asks = (verb, resource, name) => fs.appendFileSync(path.join(root, 'asked.jsonl'), JSON.stringify({ as, verb, resource, name }) + '\n');
    if (as && argv[0] !== 'patch') asks(argv[0] === 'auth' ? 'create' : argv[0], argv[0] === 'auth' ? 'selfsubjectrulesreviews' : String(argv[1]), null);
    const loses = (kind) => { if (state.loses && state.loses.at === kind) fs.rmSync(state.loses.file, { force: true }); };   // `loses`: a file of the suite's own is taken away right after an object of that kind was written
    const NO_TIME = 'Error from server (Timeout): the server was unable to return a response in the time allotted, but may still be processing the request';   // no answer
    if (as && state.lateProofs) fail(NO_TIME);   // every proof, the can-i list too
    // `unanswered`, `refusedAsk`: calls by their first words («get role», «get deployment/<name>», «get secret -o name», «create token», «config view») nobody answers, or the server refuses
    const among = (k) => [`${argv[0]} ${argv[1]}`, `${argv[0]} ${argv[1]}/${argv[2]}`, `${argv[0]} ${argv[1]} -o ${flag('-o')}`].some((x) => [].concat(state[k] || []).includes(x));
    if (among('unanswered')) fail(NO_TIME);
    if (among('refusedAsk')) fail(`Error from server (Forbidden): ${argv[1]} is forbidden: User "made-up-owner" cannot ${argv[0]} it`);
    if (argv[0] === 'auth' && as) {
      const lines = ['Resources                                       Non-Resource URLs   Resource Names   Verbs', 'selfsubjectreviews.authentication.k8s.io        []                  []               [create]', '                                                [/api/*]            []               [get]'];
      for (const [k, b] of Object.entries(sd.bindings)) if (k.startsWith(`${ns}/`) && b.subjects.some((x) => `system:serviceaccount:${x.namespace}:${x.name}` === as)) { const r = sd.roles[`${ns}/${b.roleRef.name}`]; if (r) for (const rule of r.rules) for (const n of rule.resourceNames.length ? [...rule.resourceNames].sort() : ['']) lines.push(`deployments.apps                                []                  [${n}]   [${rule.verbs.join(' ')}]`); }   // the client breaks a rule down before it prints it: one row for each name
      if (state.extraRule) lines.push('secrets                                         []                  []               [get]');
      return say(lines.join('\n') + '\n');
    }
    if (argv[0] === 'apply') {
      const list = stdin(), names = [];
      for (const it of list.items || [list]) {
        if (state.failApply === it.kind) fail(`Error from server (Forbidden): ${it.kind} could not be applied`);
        const k = `${it.metadata.namespace}/${it.metadata.name}`;
        if (it.kind === 'ConfigMap') { sd.configmaps[k] = it.data; sd.cmrv = sd.cmrv || {}; sd.cmrv[k] = (sd.cmrv[k] || 0) + 1; } else if (it.kind === 'Role') sd.roles[k] = it; else if (it.kind === 'RoleBinding') sd.bindings[k] = it;
        else if (it.kind === 'ValidatingAdmissionPolicyBinding') (sd.vapBindings = sd.vapBindings || {})[it.metadata.name] = it;   // 主开发 r8664: a binding of the policy (cluster-wide, by its name)
        else if (it.kind === 'NetworkPolicy') { sd.netpols = sd.netpols || {}; if (state.netRace) sd.netpols[k] = OTHERS(it); if (sd.netpols[k]) state.netMerged = true; sd.netpols[k] = it; }   // 主开发 r15122: an apply goes OVER what stands (a red copy of the kit that applies)
        else fail('the fake applies no ' + it.kind);
        names.push(`${it.kind.toLowerCase()}/${it.metadata.name}`);
      }
      save(); for (const it of list.items || [list]) loses(it.kind); return say(names.join('\n') + '\n');
    }
    if (argv[0] === 'delete' && argv[1] === 'validatingadmissionpolicybinding') {   // 主开发 r8664: a binding removed by its exact name
      if (state.failDelete === 'the fence') fail(`Error from server (Forbidden): the binding "${argv[2]}" was not deleted`);
      const m = sd.vapBindings || {};
      if (!m[argv[2]]) { if (argv.includes('--ignore-not-found')) return say(''); fail(`Error from server (NotFound): validatingadmissionpolicybindings.admissionregistration.k8s.io "${argv[2]}" not found`); }
      delete m[argv[2]]; save(); return say(`validatingadmissionpolicybinding.admissionregistration.k8s.io "${argv[2]}" deleted\n`);
    }
    // ── 主开发 r15122: THE SERVICE's NETWORK RULES (`standing.netpols`, by namespace/name), listed whole, made by a CREATE (a name that
    // stands is refused), removed by name. `netRace`: another hand's object of that name comes just before the create; `netCreateLost`:
    // the rule is made, its answer never comes; `netHold`: made, its answer held until the suite writes the file `go` (60 s at most); `failDelete: 'networkpolicy'`: the delete is not answered; `netKeep`: «deleted», and it stands; `netThen`: what stands from the first list on (主开发 r15163 (a): the rules change while the plan waits for its word); `netDrop`: made, and gone before it is read back; `netUnmark`: a webhook takes every mark off what is made; `netDelHold`: removed, its answer held as `netHold` holds the create's; `netStop`: «create» (made) or «delete» (not removed yet), and the terminal's own stop reaches the client there
    const NP = 'networkpolicies.networking.k8s.io', nets = sd.netpols || (sd.netpols = {});
    if (argv[0] === 'get' && argv[1] === NP && !argv[2].startsWith('-') && ![].concat(state.forbid || []).includes(NP)) {   // one, by its name
      if (!nets[key(argv[2])]) fail(`Error from server (NotFound): ${NP} "${argv[2]}" not found`);
      return say(flag('-o') === 'name' ? `networkpolicy.networking.k8s.io/${argv[2]}\n` : JSON.stringify(nets[key(argv[2])]));
    }
    // 主开发 r15152, step two: WHERE THE CLUSTER's OWN API STANDS — the service every cluster has, and the addresses behind it (`apiEnds`).
    // `apiThen`: those addresses from the first list on (the API moves while the plan waits for its word)
    const API_ENDS = 'endpointslices.discovery.k8s.io';
    // `lateRead`: { a kind: how many reads of it are answered before the server has no time for it any more }
    if (argv[0] === 'get' && state.lateRead && Object.prototype.hasOwnProperty.call(state.lateRead, argv[1])) { if (state.lateRead[argv[1]] <= 0) fail(NO_TIME); state.lateRead[argv[1]]--; save(); }
    if (argv[0] === 'get' && argv[1] === 'service' && argv[2] === 'kubernetes' && ns === 'default' && ![].concat(state.forbid || []).includes('service')) return say(JSON.stringify({ apiVersion: 'v1', kind: 'Service', metadata: { name: 'kubernetes', namespace: ns }, spec: { clusterIP: '192.0.2.1', type: 'ClusterIP', ports: [{ name: 'https', port: 443, protocol: 'TCP', targetPort: 6443 }] } }));
    if (argv[0] === 'get' && argv[1] === API_ENDS && ns === 'default' && ![].concat(state.forbid || []).includes(API_ENDS)) {
      const ends = state.apiEnds || ['192.0.2.9'];
      if (state.apiThen) { state.apiEnds = state.apiThen; delete state.apiThen; save(); }
      const items = flag('-l') === 'kubernetes.io/service-name=kubernetes' ? [{ metadata: { name: 'kubernetes', namespace: ns }, addressType: 'IPv4', ports: [{ name: 'https', port: 6443, protocol: 'TCP' }], endpoints: ends.map((x) => ({ addresses: [x], conditions: { ready: true } })) }] : [];
      return say(JSON.stringify({ apiVersion: 'v1', kind: 'List', metadata: {}, items }));
    }
    if (argv[0] === 'get' && argv[1] === NP && ![].concat(state.forbid || []).includes(NP)) {
      const items = Object.values(nets).filter((x) => x.metadata.namespace === ns);
      if (state.netThen) { sd.netpols = state.netThen; delete state.netThen; save(); }
      return say(JSON.stringify({ apiVersion: 'v1', kind: 'List', metadata: {}, items }));
    }
    if (argv[0] === 'create' && argv[1] === '-f') {
      const it = stdin(), k = `${it.metadata.namespace}/${it.metadata.name}`;
      if (it.kind !== 'NetworkPolicy') fail('the fake creates no ' + it.kind);
      if (state.netRace) { nets[k] = OTHERS(it); save(); }
      if (nets[k]) fail(`Error from server (AlreadyExists): error when creating "STDIN": ${NP} "${it.metadata.name}" already exists`);
      nets[k] = state.netUnmark ? { ...it, metadata: { ...it.metadata, annotations: {} } } : it; save();
      if (state.netHold) for (let i = 0; i < 600 && !fs.existsSync(path.join(root, 'go')); i++) sleep(0.1);
      if (state.netDrop) { delete nets[k]; save(); }
      if (state.netStop === 'create') { process.kill(process.pid, 'SIGINT'); sleep(30); }   // itself
      loses(it.kind);
      if (state.netCreateLost) fail('Error from server (Timeout): the server was unable to return a response in the time allotted');
      return say(`networkpolicy.networking.k8s.io/${it.metadata.name}\n`);
    }
    if (argv[0] === 'delete' && argv[1] === NP) {
      if (state.failDelete === 'networkpolicy') fail('Unable to connect to the server: net/http: TLS handshake timeout');
      if (!nets[key(argv[2])]) { if (argv.includes('--ignore-not-found')) return say(''); fail(`Error from server (NotFound): ${NP} "${argv[2]}" not found`); }
      if (state.netStop === 'delete') { process.kill(process.pid, 'SIGINT'); sleep(30); }   // itself
      if (!state.netKeep) { delete nets[key(argv[2])]; save(); }
      if (state.netDelHold) for (let i = 0; i < 600 && !fs.existsSync(path.join(root, 'go')); i++) sleep(0.1);
      return say(`networkpolicy.networking.k8s.io "${argv[2]}" deleted\n`);
    }
    if (argv[0] === 'delete' && (argv[1] === 'role' || argv[1] === 'rolebinding')) {
      if (state.failDelete === argv[1]) fail(`Error from server (Forbidden): ${argv[1]}s.rbac.authorization.k8s.io "${argv[2]}" is forbidden: the delete was refused`);   // a take-back that FAILS (r7627 (7))
      const m = argv[1] === 'role' ? sd.roles : sd.bindings;
      if (!m[key(argv[2])]) fail(`Error from server (NotFound): ${argv[1]}s.rbac.authorization.k8s.io "${argv[2]}" not found`);
      delete m[key(argv[2])]; save(); return say(`${argv[1]}.rbac.authorization.k8s.io "${argv[2]}" deleted\n`);
    }
    const at = ns === N.serviceNs;   // the service stands in ITS namespace alone
    if (argv[0] === 'scale' && argv[2] === N.service) {
      if (!at || !sd.service) fail('error: no objects passed to scale deployments.apps "releaser" not found');   // the client's own word: it names no «(NotFound)»
      if (state.failScale) fail('Error from server (Forbidden): deployments.apps "releaser" is forbidden: User "made-up-owner" cannot patch resource "deployments/scale"');
      sd.service.replicas = Number(String(flag('--replicas') || (argv.find((x) => x.startsWith('--replicas=')) || '').slice(11))); save(); return say('deployment.apps/releaser scaled\n');
    }
    if (argv[0] === 'get' && argv[1] === 'deployment' && argv[2] === N.service) {
      if (!at || !sd.service) fail('Error from server (NotFound): deployments.apps "releaser" not found');
      return say(JSON.stringify({ kind: 'Deployment', metadata: { name: N.service }, spec: { replicas: sd.service.replicas, template: { metadata: { labels: state.serviceLabels || N.serviceLabels } } }, status: { readyReplicas: state.serviceStuck ? 0 : sd.service.replicas } }));
    }
    if (argv[0] === 'logs' && argv[1] === `deployment/${N.service}` && argv[argv.indexOf('-c') + 1] === N.serviceContainer) {   // r7760 (1b): the service's log — the last --tail lines, then --limit-bytes from their start
      if (!sd.service) fail('Error from server (NotFound): deployments.apps "releaser" not found');
      if (!sd.service.replicas) fail('error: no running pod of deployment/releaser');
      const num = (pre, d) => Number((argv.find((x) => x.startsWith(pre)) || pre + d).slice(pre.length)), tail = num('--tail=', '-1'), lim = num('--limit-bytes=', '0');
      const lines = [].concat(state.serviceLog || []), kept = tail >= 0 ? lines.slice(Math.max(0, lines.length - tail)) : lines, text = kept.map((l) => l + '\n').join('');
      return say(lim > 0 ? Buffer.from(text).subarray(0, lim).toString('utf8') : text);
    }
    if (argv[0] === 'get' && argv[1] === 'configmap' && sd.configmaps[key(argv[2])]) return say(flag('-o') === 'name' ? `configmap/${argv[2]}\n` : JSON.stringify({ kind: 'ConfigMap', metadata: { name: argv[2], namespace: ns, resourceVersion: String((sd.cmrv || {})[key(argv[2])] || 1) }, data: sd.configmaps[key(argv[2])] }));
    if (argv[0] === 'get' && (argv[1] === 'role' || argv[1] === 'rolebinding') && ![].concat(state.forbid || []).includes(argv[1]) && (argv[1] === 'role' ? sd.roles : sd.bindings)[key(argv[2])]) return say(flag('-o') === 'json' ? JSON.stringify((argv[1] === 'role' ? sd.roles : sd.bindings)[key(argv[2])]) : `${argv[1]}.rbac.authorization.k8s.io/${argv[2]}\n`);
    if (argv[0] === 'get' && argv[1] === 'validatingadmissionpolicy' && sd.policy && argv[2] === N.policy) return say(`validatingadmissionpolicy.admissionregistration.k8s.io/${argv[2]}\n`);
    if (argv[0] === 'get' && argv[1] === 'validatingadmissionpolicybinding' && argv[2] !== N.policyBinding) {   // 主开发 r8664: another binding of the policy, by its name
      if (state.failBindingRead) fail('Unable to connect to the server: net/http: TLS handshake timeout');
      const b = (sd.vapBindings || {})[argv[2]];
      if (!b) fail(`Error from server (NotFound): validatingadmissionpolicybindings.admissionregistration.k8s.io "${argv[2]}" not found`);
      return say(argv.includes('json') ? JSON.stringify(b) + '\n' : `validatingadmissionpolicybinding.admissionregistration.k8s.io/${argv[2]}\n`);
    }
    if (argv[0] === 'get' && argv[1] === 'validatingadmissionpolicybinding' && sd.policyBinding && argv[2] === N.policyBinding) return say(`validatingadmissionpolicybinding.admissionregistration.k8s.io/${argv[2]}\n`);
    if (argv[0] === 'get' && argv[1] === 'secret' && sd.secrets[key(argv[2])] && flag('-o') === 'name') return say(`secret/${argv[2]}\n`);
    if (argv[0] === 'get' && argv[1] === 'secret' && sd.secrets[key(argv[2])]) { const x = sd.secrets[key(argv[2])]; if (state.replaced) { state.replaced += 1; save(); } return say(JSON.stringify({ apiVersion: 'v1', kind: 'Secret', metadata: { name: argv[2], namespace: ns, resourceVersion: String(x.rv), labels: { made: 'up' } }, type: 'Opaque', data: x.data })); }
    // ── B-079b step two, unit 1: THE ACCESS-RULE OBJECTS, listed whole: the platform's own (below), what a leg plants (`state.rbac`, a list
    // a kind, each item with its namespace) and what the open wrote. `rbacTurns`: every other read of a list comes in the other order;
    // `rbacAnswer`: one kind's answer is no JSON, cut short, late (it comes once the leg wrote `stop-sent` beside this file, 30 s at most), never comes, or the program is stopped at it (Ctrl-C). A kind named in `forbid` is refused below, as every read
    const AR = /^(clusterroles|clusterrolebindings|roles|rolebindings)\.rbac\.authorization\.k8s\.io$/.exec(argv[0] === 'get' ? argv[1] || '' : '');
    if (AR && ![].concat(state.forbid || []).includes(argv[1])) {
      const kind = AR[1], how = (state.rbacAnswer || {})[kind], held = kind === 'roles' ? sd.roles : kind === 'rolebindings' ? sd.bindings : {};
      if (how === 'never') sleep(30);
      if (how === 'late') for (let i = 0; i < 600 && !fs.existsSync(path.join(root, 'stop-sent')); i++) sleep(0.05);
      if (how === 'stopped') { process.kill(process.pid, 'SIGINT'); sleep(30); }   // itself, as the terminal's own stop reaches it
      if (how === 'not json') return say('not a list\n');
      const items = [...(PLATFORM[kind] || []), ...((state.rbac || {})[kind] || []), ...Object.values(held)].filter((x) => /^cluster/.test(kind) || x.metadata.namespace === ns);
      if (state.rbacTurns) { const k = `${kind} ${ns}`, n = state.rbacTurns[k] = (state.rbacTurns[k] || 0) + 1; save(); if (n % 2 === 0) items.reverse(); }
      return say(JSON.stringify({ apiVersion: 'v1', kind: 'List', metadata: how === 'cut' ? { continue: 'made-up' } : {}, items }));
    }
    // ── K7, THE ACCEPTANCE KIT's READS (made-up answers in the tools' shapes) ──
    if (argv[0] === 'get' && argv[1] === 'namespace') { if (argv[2] !== USERS && argv[2] !== N.serviceNs) fail(`Error from server (NotFound): namespaces "${argv[2]}" not found`); return say(`namespace/${argv[2]}\n`); }
    if (argv[0] === 'logs' && argv[1] === '--help') return say(['Print the logs for a container in a pod or specified resource.', '  -c, --container=\'\': Print the logs of this container', ...(state.helpLacks === '--limit-bytes' ? [] : ['      --limit-bytes=0: Maximum bytes of logs to return.']), '      --tail=-1: Lines of recent log file to display.'].join('\n') + '\n');
    if (argv[0] === 'config' && argv[1] === 'view') return say(JSON.stringify({ apiVersion: 'v1', kind: 'Config', clusters: [{ name: 'made-up', cluster: { server: 'https://made-up.example:6443', 'certificate-authority-data': Buffer.from('a made-up authority').toString('base64') } }], users: [{ name: 'made-up-owner', user: { token: state.ownerToken || 'none' } }], contexts: [{ name: 'made-up', context: { cluster: 'made-up', user: 'made-up-owner' } }], 'current-context': 'made-up' }));
    if (argv[0] === 'create' && argv[1] === 'token') {   // a TokenRequest: nothing stays but the fake's memory of whom it named (built at run time: no token-shaped literal)
      const seg = (n) => require('crypto').randomBytes(n).toString('base64url'), t = ['ey', 'J', seg(18), '.', seg(30), '.', seg(24)].join('');
      state.tokens = { ...(state.tokens || {}), [t]: `system:serviceaccount:${ns}:${argv[2]}` }; save(); return say(t + '\n');
    }
    if (argv[0] === 'replace' && argv.includes('--dry-run=server')) {   // a SERVER DRY RUN: judged, never kept
      const it = stdin(), x = sd.secrets[`${it.metadata.namespace}/${it.metadata.name}`];
      if (it.kind !== 'Secret' || !x) fail(`Error from server (NotFound): secrets "${it.metadata.name}" not found`);
      if (String(it.metadata.resourceVersion) !== String(x.rv) && !state.conflictBlind) fail(`Error from server (Conflict): Operation cannot be fulfilled on secrets "${it.metadata.name}": the object has been modified; please apply your changes to the latest version and try again`);
      return say(`secret/${it.metadata.name} replaced (server dry run)\n`);
    }
    if (argv[0] === 'replace') {
      const it = stdin();   // read ONCE
      if (it.kind === 'ConfigMap') {   // r7627: the record's conditional write — its resourceVersion as read, else a conflict
        const k = `${it.metadata.namespace}/${it.metadata.name}`; sd.cmrv = sd.cmrv || {};
        if (!sd.configmaps[k]) fail(`Error from server (NotFound): configmaps "${it.metadata.name}" not found`);
        if (state.bumpRecord) { sd.cmrv[k] = (sd.cmrv[k] || 1) + 1; delete state.bumpRecord; save(); }   // another by-hand verb changed it since the read (ONCE: kept before the conflict exits)
        if (String(it.metadata.resourceVersion) !== String(sd.cmrv[k] || 1)) fail(`Error from server (Conflict): Operation cannot be fulfilled on configmaps "${it.metadata.name}": the object has been modified; please apply your changes to the latest version and try again`);
        sd.configmaps[k] = it.data; sd.cmrv[k] = (sd.cmrv[k] || 1) + 1; save(); return say(`configmap/${it.metadata.name}\n`);
      }
      const x = sd.secrets[`${it.metadata.namespace}/${it.metadata.name}`];
      if (it.kind !== 'Secret' || !x) fail(`Error from server (NotFound): secrets "${it.metadata.name}" not found`);
      if (state.bumpPresets) { x.rv += 1; delete state.bumpPresets; save(); }   // another writer changed it since the read (ONCE: kept before the conflict exits)
      if (String(it.metadata.resourceVersion) !== String(x.rv)) fail(`Error from server (Conflict): Operation cannot be fulfilled on secrets "${it.metadata.name}": the object has been modified; please apply your changes to the latest version and try again`);
      x.prev = x.data; x.at = Date.now(); x.lateReads = state.propagateReads || 0; x.data = it.data; x.rv += 1; state.replaced = 1; save(); return say(`secret/${it.metadata.name}\n`);
    }
    if (argv[0] === 'exec') {   // B-0a39 (主开发 r10351 (D)): a pod that has ENDED (phase Failed / Succeeded) takes no exec — the real kubectl's own refusal
      const ended = Object.values(state.pods || {}).flat().find((p) => p && p.metadata && p.metadata.name === argv[1] && ['Failed', 'Succeeded'].includes(String((p.status || {}).phase || '')));
      if (ended) fail(`error: cannot exec into a container in a completed pod; current phase is ${ended.status.phase}`);
    }
    if (argv[0] === 'exec' && argv[argv.length - 1] === `${N.presetsMount}/fleet.json`) {   // K7: the POD's view of the cluster presets — the chart's projected key, a moment late
      if (state.podReadRefused) fail(`Error from server (Forbidden): pods "${argv[1]}" is forbidden: User cannot create resource "pods/exec" in the namespace`);   // 主开发 r8642 (3): a pod read that never succeeds
      // r9736: «a moment late» COUNTED IN READS (propagateReads: the first reads after a write serve the old bytes) — a lag in ms was
      // outlasted by a slow runner's own reads before the kit's first pod read (the hosted run's «0 min»); propagateMs kept for a world that asks it
      const x = sd.secrets[`${USERS}/${N.presetsSecret}`], byReads = !!(x && x.lateReads > 0), late = byReads || !!(x && x.at && Date.now() - x.at < (state.propagateMs || 0)), data = x ? (late ? x.prev : x.data) || {} : {};
      if (byReads) { x.lateReads -= 1; state.lateServed = (state.lateServed || 0) + 1; save(); }
      if (data[N.fleetKey] === undefined) fail(`head: cannot open '${argv[argv.length - 1]}' for reading: No such file or directory`);
      return say(Buffer.from(String(data[N.fleetKey]), 'base64').toString('utf8').slice(0, Number(argv[argv.indexOf('head') + 2])));
    }
    if (argv[0] === 'exec') {
      const user = String(argv[1]).replace(/^vibespace-/, '').replace(/-p$/, ''), text = (state.flags || {})[user];
      if (text === undefined) fail(`head: cannot open '${argv[argv.length - 1]}' for reading: No such file or directory`);
      return say(String(text).slice(0, Number(argv[argv.indexOf('head') + 2])));   // head's own -c (the read's byte bound)
    }
    if (argv[0] === 'patch' && argv.includes('--dry-run=server') && as) {
      // 主开发 r15290 (3), THE CLIENT's OWN WAY (kubectl pkg/cmd/patch/patch.go RunPatch; cli-runtime pkg/resource/builder.go and visitor.go, the same at
      // v0.29, v0.31 and v0.34): an object NAMED among the arguments is GOT first, as whoever asks; one handed over on standard input is never
      // asked for, and its patch alone goes out
      const handed = argv[1] === '-f' && argv[2] === '-', text = handed ? fs.readFileSync(0, 'utf8') : '';
      if (handed && !text.trim()) fail('error: no objects passed to patch');
      const it = handed ? JSON.parse(text) : { apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: argv[2] } }, dep = it.metadata.name, ops = JSON.parse(flag('-p')), r = relOfUser(userOfDep(dep));
      if (it.apiVersion !== 'apps/v1' || it.kind !== 'Deployment') fail(`error: resource mapping not found for name: "${dep}" namespace: "${it.metadata.namespace || ''}" from "STDIN": no matches for kind "${it.kind}" in version "${it.apiVersion}"`);
      if (it.metadata.namespace && it.metadata.namespace !== ns) fail(`error: the namespace from the provided object "${it.metadata.namespace}" does not match the namespace "${ns}". You must pass '--namespace=${it.metadata.namespace}' to perform this operation.`);
      const rules = Object.entries(sd.bindings).filter(([k, b]) => k.startsWith(`${ns}/`) && b.subjects.some((x) => `system:serviceaccount:${x.namespace}:${x.name}` === as)).flatMap(([, b]) => (sd.roles[`${ns}/${b.roleRef.name}`] || {}).rules || []);
      const asked = (verb) => { asks(verb, 'deployments', dep); if (!rules.some((rule) => rule.resourceNames.includes(dep) && rule.verbs.includes(verb))) fail(`Error from server (Forbidden): deployments.apps "${dep}" is forbidden: User "${as}" cannot ${verb} resource "deployments" in API group "apps" in the namespace "${ns}"`); };
      if (!handed) asked('get');
      asked('patch');
      const flip = ops.length === 3 && ops[0].op === 'test' && ops[0].path === '/spec/paused' && ops[1].op === 'test' && /annotations/.test(ops[1].path) && ops[2].op === 'replace' && ops[2].path === '/spec/paused' && ops[2].value === false;
      // 主开发 r8664: THE SELECTOR MODELLED — the fence answers only in a namespace a binding of the policy selects: the people's binding its
      // own namespace (the tree's selector), another binding by its namespaceSelector over the namespace's labels (its OWN name label, set by
      // the cluster, and any label a leg put on it)
      const labels = { 'kubernetes.io/metadata.name': ns, ...((state.nsLabels || {})[ns] || {}) };
      const selects = (b) => { const ml = (((b.spec || {}).matchResources || {}).namespaceSelector || {}).matchLabels || {}; return (b.spec || {}).policyName === N.policy && Object.keys(ml).length > 0 && Object.entries(ml).every(([k, v]) => labels[k] === v); };
      const by = sd.policyBinding && ns === (N.peopleNs || 'fleet-users') ? N.policyBinding : (Object.values(sd.vapBindings || {}).find(selects) || { metadata: {} }).metadata.name;
      if (sd.policy && by && !state.policyOff && !flip) fail(`Error from server (Forbidden): deployments.apps "${dep}" is forbidden: ValidatingAdmissionPolicy '${N.policy}' with binding '${by}' denied request: ${(N.policyMessages || []).find((m) => (ops.length === 0 ? /un-pauses/ : ops.some((op) => /^\/metadata\/annotations/.test(op.path)) ? /annotations/ : /spec/).test(m)) || 'made-up'}`);   // K7: the tree's own message of the validation that fails
      if (!r || r.deployment.spec.paused !== true) fail('The request is invalid: the test of /spec/paused failed');
      return say(`deployment.apps/${dep} patched (server dry run)\n`);
    }
    if (argv[0] === 'auth') {
      if (state.refuseImpersonate) fail('Error from server (Forbidden): serviceaccounts "releaser" is forbidden: User "made-up-owner" cannot impersonate resource "serviceaccounts" in API group "" in the namespace "rollout-system"');
      return say('Resources   Non-Resource URLs   Resource Names   Verbs\nselfsubjectreviews.authentication.k8s.io   []   []   [create]\n');
    }
    if (argv[0] === 'get' && argv[1] === 'deployment') {
      const r = relOfUser(userOfDep(argv[2]));
      if (r && [].concat(state.lateDeployment || []).includes(r.values.user)) fail(NO_TIME);   // this release's Deployment is not read
      if (!r || ns !== USERS || [].concat(state.noDeployment || []).includes(r.values.user)) fail('Error from server (NotFound): deployments.apps "' + argv[2] + '" not found');
      return say(JSON.stringify(r.deployment));
    }
    if (argv[0] === 'get' && argv[1] === 'pods') { const sel = String(flag('-l')), user = sel.startsWith(`${N.label}=`) ? sel.slice(N.label.length + 1) : null; if ([].concat(state.failPods || []).includes(user)) fail('Error from server (ServiceUnavailable): the server is currently unable to handle the request (get pods)'); return say(JSON.stringify({ items: state.pods[user] || [] })); }
    if (argv[0] === 'get' && [].concat(state.forbid || []).includes(argv[1])) fail('Error from server (Forbidden): ' + argv[1] + ' "' + argv[2] + '" is forbidden: User "made-up-owner" cannot get resource "' + argv[1] + '"');   // a read REFUSED: «not read», never «absent»
    if (argv[0] === 'get') fail('Error from server (NotFound): ' + argv[1] + ' "' + argv[2] + '" not found');
    if (argv[0] === 'patch' && argv[1] === 'deployment') {
      const r = relOfUser(userOfDep(argv[2])); if (!r) fail('Error from server (NotFound): deployments.apps "' + argv[2] + '" not found');
      const ops = JSON.parse(flag('-p')), d = r.deployment;
      for (const op of ops) {
        if (op.op === 'test' && op.path === '/spec/paused' && d.spec.paused !== op.value) fail('The request is invalid: the test of /spec/paused failed');
        if (op.op === 'test' && /annotations/.test(op.path) && (op.path !== `/spec/template/metadata/annotations/${N.builtFor}` || d.spec.template.metadata.annotations[N.builtFor] !== op.value)) fail('The request is invalid: the test of the annotation failed');
      }
      d.spec.paused = false; d.metadata.generation += 1; d.status.observedGeneration = d.metadata.generation;
      rollOut(state, r.values.user, r); save(); return say('deployment.apps/' + argv[2] + ' patched\n');
    }
    fail('the fake kubectl knows no ' + argv.join(' '));
  }
};
/** the platform's own access rules, three of the shapes every cluster starts with: its administrators' group, a component's user, a
 *  controller's account bound by its own role (their names are the platform's: https://kubernetes.io/docs/reference/access-authn-authz/rbac/) */
const ROLE_OF = (name, rules) => ({ kind: 'ClusterRole', metadata: { name }, rules }), BOUND = (name, role, subject) => ({ kind: 'ClusterRoleBinding', metadata: { name }, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'ClusterRole', name: role }, subjects: [subject] });
const PLATFORM = {
  clusterroles: [ROLE_OF('cluster-admin', [{ apiGroups: ['*'], resources: ['*'], verbs: ['*'] }, { nonResourceURLs: ['*'], verbs: ['*'] }]), ROLE_OF('system:kube-controller-manager', [{ apiGroups: [''], resources: ['secrets', 'serviceaccounts'], verbs: ['create'] }, { apiGroups: [''], resources: ['serviceaccounts/token'], verbs: ['create'] }]), ROLE_OF('system:controller:job-controller', [{ apiGroups: [''], resources: ['pods'], verbs: ['create', 'delete', 'list', 'patch', 'watch'] }])],
  clusterrolebindings: [BOUND('cluster-admin', 'cluster-admin', { kind: 'Group', name: 'system:masters' }), BOUND('system:kube-controller-manager', 'system:kube-controller-manager', { kind: 'User', name: 'system:kube-controller-manager' }), BOUND('system:controller:job-controller', 'system:controller:job-controller', { kind: 'ServiceAccount', name: 'job-controller', namespace: 'kube-system' })],
};
function setPath(o, k, v) { const ks = k.split('.'); let x = o; for (const p of ks.slice(0, -1)) x = x[p] = x[p] && typeof x[p] === 'object' ? x[p] : {}; x[ks[ks.length - 1]] = v === 'true' ? true : v === 'false' ? false : v; }
function rollOut(state, user, r) {
  const N = state.names || {}, id = r.deployment.spec.template.metadata.annotations[N.builtFor];
  r.deployment.status.updatedReplicas = r.deployment.spec.replicas;
  // B-0a39 (D)'s follow (主开发 r10489 (4)): `endedFirst` keeps an ENDED record listed FIRST through a rollout — evicted, its container
  // still waiting «ContainerCreating» (a word that is not the instance's)
  const ended = [].concat(state.endedFirst || []).includes(user) ? [{ metadata: { name: 'vibespace-' + user + '-gone', creationTimestamp: new Date(Date.now() - 86400000).toISOString() }, status: { phase: 'Failed', reason: 'Evicted', containerStatuses: [{ ready: false, state: { waiting: { reason: 'ContainerCreating' } } }] } }] : [];
  state.pods[user] = [...ended, { metadata: { name: 'vibespace-' + user + '-p', creationTimestamp: new Date().toISOString(), annotations: { [N.builtFor]: id } },
    status: { containerStatuses: [r.stuck && !(r.fixedBy && (r.values.image || {}).tag === r.fixedBy) ? { ready: false, state: { waiting: { reason: 'ImagePullBackOff' } } } : { ready: true, state: { running: {} } }] } }];   // R2's --back: a corrected image (fixedBy) comes back
}
function render(values, N) {
  const dep = N.prefix + values.user, gen = (values.podUpdate || {}).generation || '', hold = values.rollout && values.rollout.hold === true;
  const fleet = JSON.stringify({ podStaged: gen || undefined, podRelease: values.podRelease ? { url: values.podRelease.url, key: values.podRelease.key } : undefined });   // the seed AS HANDED (r7313 S7)
  const claim = (values.storage || {}).existingClaim || dep, osl = values.opslog && values.opslog.enabled === true ? `u-${values.user}-opslog` : null;
  return ['---', '# Source: vibespace-user/templates/main.yaml', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: ' + dep, 'type: Opaque', 'data:', '  password: cHc=',
    '---', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: ' + dep + '-preset-override', 'stringData: { road.json: ' + JSON.stringify(fleet) + ' }',
    '---', 'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: ' + dep, 'spec:', '  replicas: 1', ...(hold ? ['  paused: true'] : []), '  strategy: { type: Recreate }',
    '  template:', '    metadata:', '      annotations:', '        ' + N.builtFor + ': "' + gen + '"', '    spec:', '      containers:', '        - name: vibespace',
    '          image: "vibespace:' + ((values.image || {}).tag || '1.0.0') + '"', '          env:', '            - name: VIBESPACE_PASSWORD', '              valueFrom: { secretKeyRef: { name: ' + dep + ', key: password } }',
    ...(osl ? ['mons', 'fsName', 'client', 'key', 'path'].flatMap((k) => ['            - name: VIBESPACE_OPSLOG_' + k.toUpperCase(), '              valueFrom: { secretKeyRef: { name: ' + osl + ', key: ' + k + ' } }']) : []),
    '      volumes:', '        - name: home', '          persistentVolumeClaim: { claimName: ' + claim + ' }',
    ...((values.storage || {}).existingClaim ? [] : ['---', 'apiVersion: v1', 'kind: PersistentVolumeClaim', 'metadata:', '  name: ' + dep, 'spec: { accessModes: [ReadWriteOnce] }']), ''].join('\n');
}
