'use strict';
// THE FAKE helm AND kubectl of scripts/test-fleet-stage.mjs (row B-079b K5's runners, R1): ONE made-up fleet in a state file beside
// this file (the suite copies it into its scratch root, the two programs into `bin/` there), every call logged (the program, its argument array, its environment's NAMES — never a value). No network,
// no cluster: the owner's commands run against this only. Made-up names throughout.
const fs = require('fs');
const path = require('path');

module.exports = function fake(prog, argv) {
  const root = __dirname, stateFile = path.join(root, 'state.json');   // the suite copies this file into its scratch root, the programs into bin/ beside it
  const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  fs.appendFileSync(path.join(root, 'acts.jsonl'), JSON.stringify({ prog, argv, env: Object.keys(process.env).sort() }) + '\n');
  const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
  const say = (t) => process.stdout.write(t);
  const fail = (t, code = 1) => { process.stderr.write(t + '\n'); process.exit(code); };
  const sleep = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
  const flag = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };
  if (state.hang && state.hang[prog] && argv[0] === state.hang[prog]) sleep(30);
  if (state.beforeServer && prog === 'kubectl') fail('getting credentials: exec: executable file not found in $PATH');
  const relOfUser = (u) => Object.values(state.releases).find((r) => r.values.user === u);

  if (prog === 'helm') {
    if (argv[0] === 'list') return say(JSON.stringify(Object.entries(state.releases).map(([name, r]) => ({ name, namespace: 'fleet-users', status: r.status, chart: 'vibespace-user-0.2.0' }))));
    if (argv[0] === 'get' && argv[1] === 'values') { const r = state.releases[argv[2]]; return r ? say(JSON.stringify(r.values)) : fail('Error: release: not found'); }
    if (argv[0] === 'get' && argv[1] === 'manifest') { const r = state.releases[argv[2]]; return r ? say(render(r.values)) : fail('Error: release: not found'); }
    if (argv[0] === 'upgrade') {
      const r = state.releases[argv[1]]; if (!r) fail('Error: release not found');
      const values = JSON.parse(JSON.stringify(r.values));
      for (let i = 0; i < argv.length; i++) if (argv[i] === '--set') { const [k, ...v] = argv[i + 1].split('='); setPath(values, k, v.join('=')); }
      const f = flag('-f');
      if (f) {
        const st = fs.statSync(f), dst = fs.statSync(path.dirname(f));
        fs.appendFileSync(path.join(root, 'files.jsonl'), JSON.stringify({ file: f, mode: (st.mode & 0o777).toString(8), dirMode: (dst.mode & 0o777).toString(8) }) + '\n');
        Object.assign(values, JSON.parse(fs.readFileSync(f, 'utf8')));
      }
      if (argv.includes('--dry-run=server')) return say(JSON.stringify({ name: argv[1], manifest: render(values), config: values }));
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
      const tplChanged = d.spec.template.metadata.annotations['vibespace-built-for'] !== newGen || liveImage !== (values.image || {}).tag;
      d.metadata.generation += 1; d.status.observedGeneration = d.metadata.generation; d.spec.paused = hold;
      d.spec.template.metadata.annotations['vibespace-built-for'] = newGen;
      if (tplChanged) { if (hold) d.status.updatedReplicas = 0; else rollOut(state, values.user, r); }
      save(); return say('Release "' + argv[1] + '" has been upgraded.\n');
    }
    fail('the fake helm knows no ' + argv.join(' '));
  }
  if (prog === 'kubectl') {
    const ns = flag('-n');
    if (argv[0] === 'auth') return say('Resources   Non-Resource URLs   Resource Names   Verbs\nselfsubjectreviews.authentication.k8s.io   []   []   [create]\n');
    if (argv[0] === 'get' && argv[1] === 'deployment') {
      const r = relOfUser(String(argv[2]).replace(/^vibespace-/, ''));
      if (!r || ns !== 'fleet-users') fail('Error from server (NotFound): deployments.apps "' + argv[2] + '" not found');
      return say(JSON.stringify(r.deployment));
    }
    if (argv[0] === 'get' && argv[1] === 'pods') { const user = String(flag('-l')).replace('app.kubernetes.io/instance=', ''); return say(JSON.stringify({ items: state.pods[user] || [] })); }
    if (argv[0] === 'get') fail('Error from server (NotFound): ' + argv[1] + ' "' + argv[2] + '" not found');
    if (argv[0] === 'patch' && argv[1] === 'deployment') {
      const r = relOfUser(String(argv[2]).replace(/^vibespace-/, '')); if (!r) fail('Error from server (NotFound)');
      const ops = JSON.parse(flag('-p')), d = r.deployment;
      for (const op of ops) {
        if (op.op === 'test' && op.path === '/spec/paused' && d.spec.paused !== op.value) fail('The request is invalid: the test of /spec/paused failed');
        if (op.op === 'test' && /annotations/.test(op.path) && d.spec.template.metadata.annotations['vibespace-built-for'] !== op.value) fail('The request is invalid: the test of the annotation failed');
      }
      d.spec.paused = false; d.metadata.generation += 1; d.status.observedGeneration = d.metadata.generation;
      rollOut(state, r.values.user, r); save(); return say('deployment.apps/' + argv[2] + ' patched\n');
    }
    fail('the fake kubectl knows no ' + argv.join(' '));
  }
};
function setPath(o, k, v) { const ks = k.split('.'); let x = o; for (const p of ks.slice(0, -1)) x = x[p] = x[p] && typeof x[p] === 'object' ? x[p] : {}; x[ks[ks.length - 1]] = v === 'true' ? true : v === 'false' ? false : v; }
function rollOut(state, user, r) {
  const id = r.deployment.spec.template.metadata.annotations['vibespace-built-for'];
  r.deployment.status.updatedReplicas = r.deployment.spec.replicas;
  state.pods[user] = [{ metadata: { name: 'vibespace-' + user + '-p', creationTimestamp: new Date().toISOString(), annotations: { 'vibespace-built-for': id } },
    status: { containerStatuses: [r.stuck ? { ready: false, state: { waiting: { reason: 'ImagePullBackOff' } } } : { ready: true, state: { running: {} } }] } }];
}
function render(values) {
  const dep = 'vibespace-' + values.user, gen = (values.podUpdate || {}).generation || '', hold = values.rollout && values.rollout.hold === true;
  const fleet = JSON.stringify({ podStaged: gen || undefined, podRelease: values.podRelease ? { url: values.podRelease.url, key: 'x' } : undefined });
  return ['---', '# Source: vibespace-user/templates/main.yaml', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: ' + dep, 'type: Opaque', 'data:', '  password: cHc=',
    '---', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: ' + dep + '-preset-override', 'stringData: { fleet.json: ' + JSON.stringify(fleet) + ' }',
    '---', 'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: ' + dep, 'spec:', '  replicas: 1', ...(hold ? ['  paused: true'] : []), '  strategy: { type: Recreate }',
    '  template:', '    metadata:', '      annotations:', '        vibespace-built-for: "' + gen + '"', '    spec:', '      containers:', '        - name: vibespace',
    '          image: "vibespace:' + ((values.image || {}).tag || '1.0.0') + '"', '          env:', '            - name: VIBESPACE_PASSWORD', '              valueFrom: { secretKeyRef: { name: ' + dep + ', key: password } }',
    '---', 'apiVersion: v1', 'kind: PersistentVolumeClaim', 'metadata:', '  name: ' + dep, 'spec: { accessModes: [ReadWriteOnce] }', ''].join('\n');
}
