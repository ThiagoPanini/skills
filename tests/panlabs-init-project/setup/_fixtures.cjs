// Throwaway worlds for the tests of setup.cjs, under out/setup/: a fake host (a folder of bare repositories), the
// principal cloned from it, and shims of git and gh first in PATH that log every call of the script.
'use strict';
const fs = require('fs'), path = require('path');
const { spawn, spawnSync } = require('child_process');

const SKILL = path.resolve(__dirname, '../../../skills/panlabs-init-project');
const SCRIPT = path.join(SKILL, 'scripts', 'setup.cjs');
const OUT = path.resolve(__dirname, '..', 'out', 'setup');
const GIT = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
// An address that looks like GitHub and is rewritten to the folder of the fake host. «.invalid» never resolves.
const FAKE = 'https://github.example.invalid/';
const LABELS = ['needs-triage', 'needs-info', 'ready-for-agent', 'ready-for-human', 'wontfix'];
// a repository as GitHub makes it: its own labels, and a wontfix in its own words
const GITHUB_LABELS = [{ name: 'bug', description: "Something isn't working", color: 'd73a4a' }, { name: 'wontfix', description: 'This will not be worked on', color: 'ffffff' }];
const BRIEF = '# Brief\n\n## O que o lugar fixa\n\nNada é fixo.\n';
// every line of `check` is one of four kinds, or its verdict
const CHECK_LINE = /^(ok|falha|aviso|pendência) +\S|^setup: /;

const CHILD_MESSAGE = 'docs: add agent documents';
const PRINCIPAL_MESSAGE = 'chore: set up repositories and agent documents';
const DOCS = ['docs/agents/issue-tracker.md', 'docs/agents/triage-labels.md', 'docs/agents/domain.md', 'docs/delivery.md'];
const has = (text, ...pieces) => pieces.every((p) => text.includes(p));
const matches = (text, re) => (text.match(re) || []).length;

const child = (name, folder, kind, stack, extra = '') => `  - name: ${name}\n    path: ${folder}\n    kind: ${kind}\n    stack: ${stack}\n    visibility: public\n    purpose: O ${folder} do pedido.\n${extra}`;
const yaml = (link, via, repos, extra = '') => `# fixture\nversion: 2\nowner: acme\numbrella: shop\nlink: ${link}\ncreate:\n  via: ${via}\n${extra}repos:\n${repos}`;
const API = child('shop-api', 'api', 'app', 'python', '    after: []\n');
const INFRA = child('shop-infra', 'infra', 'infra', 'terraform', '    after: [shop-api]\n');
const WEB = child('shop-web', 'web', 'app', 'nextjs', '    after: [shop-infra]\n');
const THREE = yaml('submodule', 'direct', API + INFRA + WEB);
const NAMES = ['shop-api', 'shop-infra', 'shop-web'];
const FOLDERS = ['api', 'infra', 'web'];

let passed = 0;
function ok(name, condition, why = '') {
  if (!condition) { console.log(`FAIL ${name}: ${String(why).slice(-1800)}`); process.exit(1); }
  passed++;
  console.log(`ok ${name}`);
}
const done = () => console.log(`all ok: ${passed} checks`);

const writeFile = (dir, file, content) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
};

function world(name, { github = false, hash = null } = {}) {
  const dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  const host = path.join(dir, 'host'), shim = path.join(dir, 'shim'), principal = path.join(dir, 'principal');
  const logs = { git: path.join(dir, 'git.log'), gh: path.join(dir, 'gh.log'), labels: path.join(dir, 'labels.json'), config: path.join(dir, 'gitconfig') };
  for (const d of [host, shim]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(logs.config, `[user]\n\tname = Fixture\n\temail = fixture@example.invalid\n[init]\n\tdefaultBranch = main\n[url "${host}/"]\n\tinsteadOf = ${FAKE}\n`);
  fs.writeFileSync(path.join(shim, 'git'), `#!/bin/sh\n{ for a in "$@"; do printf '%s\\037' "$a"; done; printf '\\n'; } >> "$SHIM_LOG"\nexec '${GIT}' "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(shim, 'gh'), '#!/bin/sh\nprintf \'%s\\n\' "$*" >> "$GH_LOG"\nif [ "$1 $2" = "label list" ]; then cat "$GH_LABELS"; exit 0; fi\necho "fake gh: only label list" >&2; exit 1\n', { mode: 0o755 });
  // a name alone is the label as the setup asks for it; a whole label is as someone else left it; null is a gh that fails
  const OURS = new Map(require(path.join(SKILL, 'scripts', 'setup-lib', 'project.cjs')).LABELS.map(([n, description, color]) => [n, { name: n, description, color }]));
  const setLabels = (labels) => fs.writeFileSync(logs.labels, labels === null ? 'not json' : JSON.stringify(labels.map((l) => (typeof l === 'string' ? OURS.get(l) || { name: l, description: '', color: 'ededed' } : l))));
  setLabels(LABELS);

  // GIT_CEILING_DIRECTORIES keeps every git of a test, the script's too, from climbing into the real repository.
  const env = { ...process.env, GIT_CONFIG_GLOBAL: logs.config, GIT_CONFIG_NOSYSTEM: '1', GIT_CEILING_DIRECTORIES: OUT };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_PARAMETERS']) delete env[key];
  const scriptEnv = { ...env, PATH: `${shim}${path.delimiter}${process.env.PATH}`, SHIM_LOG: logs.git, GH_LOG: logs.gh, GH_LABELS: logs.labels };

  // the test's own git: the real one, not logged
  const git = (cwd, ...args) => {
    const r = spawnSync(GIT, args, { cwd, env, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`fixture: git ${args.join(' ')} in ${cwd}: ${r.stderr || r.stdout}`);
    return r.stdout.replace(/\n$/, '');
  };
  // «name» is under the account of the principal; «owner/name» is somewhere else on the same host
  const barePath = (repo) => path.join(host, `${repo.includes('/') ? repo : `acme/${repo}`}.git`);
  // `hash` is the algorithm of the host, when it is not the one this machine would choose
  const bareAs = (repo, format) => git(host, 'init', '--quiet', '--bare', '-b', 'main', ...(format ? [`--object-format=${format}`] : []), barePath(repo));
  const bare = (repo) => bareAs(repo, hash);

  // a repository born late and already with content, put in place in one move
  const born = (repo, files) => {
    const work = path.join(dir, 'making', repo);
    fs.mkdirSync(work, { recursive: true });
    git(work, 'init', '--quiet', '-b', 'main');
    Object.entries(files).forEach(([file, content]) => writeFile(work, file, content));
    git(work, 'add', '-A');
    git(work, 'commit', '--quiet', '-m', 'chore: from template');
    git(work, 'branch', 'develop');
    git(dir, 'clone', '--quiet', '--bare', work, `${work}.git`);
    fs.mkdirSync(path.dirname(barePath(repo)), { recursive: true });
    fs.renameSync(`${work}.git`, barePath(repo));
  };

  // content that arrives later in a repository that is already there
  const fill = (repo, files) => {
    const work = path.join(dir, 'making', `${repo.replace('/', '-')}-fill`);
    git(dir, 'clone', '--quiet', barePath(repo), work);
    Object.entries(files).forEach(([file, content]) => writeFile(work, file, content));
    git(work, 'add', '-A');
    git(work, 'commit', '--quiet', '-m', 'chore: from template');
    git(work, 'push', '--quiet', 'origin', 'HEAD:main');
  };

  const origin = github ? `${FAKE}acme/shop.git` : barePath('shop');
  const createPrincipal = (files) => {
    bare('shop');
    git(dir, 'clone', '--quiet', origin, principal);
    // with the brief a discovery leaves; a file given as null is not written
    Object.entries({ 'docs/brief.md': BRIEF, ...files }).filter(([, content]) => content !== null).forEach(([file, content]) => writeFile(principal, file, content));
    git(principal, 'add', '-A');
    git(principal, 'commit', '--quiet', '-m', 'chore: first commit');
    git(principal, 'push', '--quiet', 'origin', 'main');
  };

  const result = (code, out) => ({ code, out, lines: out.split('\n').filter(Boolean), last: out.trim().split('\n').pop() });
  // the tests read every line of check, so they ask for all of them; `brief` leaves the answer as an agent gets it
  const argv = ([command, ...flags], root, brief) => [SCRIPT, command, root, ...flags, ...(command === 'check' && !brief ? ['--all'] : [])];
  const run = (args, { root = principal, extra = {}, brief = false } = {}) => {
    const r = spawnSync(process.execPath, argv(args, root, brief), { cwd: dir, env: { ...scriptEnv, ...extra }, encoding: 'utf8' });
    const out = r.stdout + r.stderr;
    // said only when broken: every command, on every path, ends with its verdict
    if (!/^setup: /.test(out.trim().split('\n').pop())) ok(`${name}: «${args.join(' ')}» ends with a setup: line`, false, out);
    if (args[0] === 'check' && !out.split('\n').filter(Boolean).every((line) => CHECK_LINE.test(line))) ok(`${name}: every line of check is of a known kind`, false, out);
    return result(r.status, out);
  };
  const start = (args) => new Promise((resolve) => {
    const child = spawn(process.execPath, argv(args, principal), { cwd: dir, env: scriptEnv });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve(result(code, out)));
  });

  const read = (file) => fs.readFileSync(path.join(principal, file), 'utf8');
  const exists = (file) => fs.existsSync(path.join(principal, file));
  // everything a second apply must leave as it is
  const snapshot = (repos = []) => [principal, ...repos.map((r) => path.join(principal, r))].map((repo) => (fs.existsSync(path.join(repo, '.git'))
    ? [git(repo, 'for-each-ref', '--format=%(refname) %(objectname)'), git(repo, 'status', '--porcelain', '--branch'), git(repo, 'rev-parse', 'HEAD')].join('\n')
    : 'absent')).join('\n==\n') + fs.readFileSync(path.join(principal, 'AGENTS.md'), 'utf8');
  const refs = (repo) => `${git(barePath(repo), 'for-each-ref', '--format=%(refname) %(objectname)')}|${git(barePath(repo), 'symbolic-ref', 'HEAD')}`;

  // what the script may never do
  const safe = () => {
    const calls = fs.readFileSync(logs.git, 'utf8').split('\n').filter(Boolean).map((line) => line.split('\x1f').filter(Boolean));
    const command = (args) => { let i = 0; while (args[i] && args[i].startsWith('-')) i += args[i] === '-C' || args[i] === '-c' ? 2 : 1; return args[i]; };
    ok(`${name}: the script never ran git push (${calls.length} git calls)`, calls.length > 0 && !calls.some((c) => command(c) === 'push'), calls.filter((c) => command(c) === 'push').join(' / '));
    const gh = fs.existsSync(logs.gh) ? fs.readFileSync(logs.gh, 'utf8').split('\n').filter(Boolean) : [];
    ok(`${name}: the script asked gh for nothing but label list`, gh.every((l) => l.startsWith('label list ')), gh.join(' / '));
  };

  return { dir, host, principal, origin, git, bare, bareAs, born, fill, createPrincipal, run, start, read, exists, snapshot, refs, safe, setLabels, barePath };
}

module.exports = {
  SKILL, OUT, FAKE, LABELS, GITHUB_LABELS, CHILD_MESSAGE, PRINCIPAL_MESSAGE, DOCS, has, matches, child, yaml, API, INFRA, WEB, THREE, NAMES, FOLDERS,
  ok, done, world, writeFile,
};
