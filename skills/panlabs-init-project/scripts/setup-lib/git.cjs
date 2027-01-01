// What the setup asks git: running it, the shape of repository addresses, and the state of remotes and folders.
// Nothing here, or anywhere in the setup, pushes.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

class Failure extends Error {}

function env() {
  const out = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete out[key];
  return out;
}
const run = (cwd, args, timeout) => spawnSync('git', args, { cwd, env: env(), encoding: 'utf8', maxBuffer: 1 << 26, timeout });
const reason = (r) => (r.error ? r.error.message : (r.stderr || r.stdout || '').trim().split('\n').filter(Boolean).slice(0, 3).join(' | '));

// git() insists, ask() accepts a «no», as null.
function git(cwd, ...args) {
  const r = run(cwd, args);
  if (r.status !== 0) throw new Failure(`git ${args[0]} falhou: ${reason(r)}`);
  return r.stdout.trim();
}
function ask(cwd, ...args) {
  const r = run(cwd, args);
  return r.status === 0 ? r.stdout.replace(/\n$/, '') : null;
}
const show = (cwd, ref, file) => {
  const r = run(cwd, ['cat-file', 'blob', `${ref}:${file}`]);
  return r.status === 0 ? r.stdout : null;
};

// Addresses: https://host/o/n.git, git@host:o/n.git, ssh://git@host/o/n.git and plain local paths.
const SCHEME = /^([a-z][a-z0-9+.-]*:\/\/[^/]*\/?)(.*)$/i;
const SCP = /^([^/]+:)(.*)$/;
function split(url) {
  const clean = url.replace(/\/+$/, '');
  const found = clean.match(SCHEME) || clean.match(SCP);
  return found ? { prefix: found[1], steps: found[2].split('/') } : { prefix: '', steps: clean.split('/') };
}
const isLocal = (url) => !SCHEME.test(url) && !SCP.test(url);
const absolute = (base, url) => (isLocal(url) ? path.resolve(base, url) : url);
function ownerAndName(url) {
  const [owner, name] = split(url).steps.slice(-2);
  return owner && name ? { owner, name: name.replace(/\.git$/, '') } : null;
}
function sibling(url, owner, name) {
  const { prefix, steps } = split(url);
  return prefix + [...steps.slice(0, -2), owner, `${name}.git`].join('/');
}
function host(url) {
  const found = url.match(/^[a-z][a-z0-9+.-]*:\/\/(?:[^@/]*@)?([^/:]+)/i) || url.match(/^(?:[^@/]*@)?([^/:]+):/);
  return found ? found[1] : '';
}
const bare = (base, url) => absolute(base, url).replace(/\/+$/, '').replace(/\.git$/, '').replace(/\/+$/, '');
const sameAddress = (a, baseA, b, baseB) => bare(baseA, a) === bare(baseB, b);
// The hosts where whoever creates a repository chooses its hash algorithm: github.com and GHE.com. On a GitHub
// server of another kind the choice does not exist, and the command that makes it is refused.
const choosesHash = (url) => /^(github\.com|.+\.ghe\.com)$/i.test(host(url));

// The hash algorithm of the repository in a folder. A git too old to say it only knows sha1, and echoes the question.
function objectFormat(dir) {
  const said = ask(dir, 'rev-parse', '--show-object-format');
  return /^sha(1|256)$/.test(said || '') ? said : 'sha1';
}

// The hash algorithm of a repository on the host, or null when it could not be read. With commits, the length of an
// object name says it. An empty repository only says it in what it announces to whoever connects, and git shows that
// in its packet trace; a host that announces none is sha1.
function remoteFormat(root, url, rows) {
  const id = rows.map((row) => row.match(/^([0-9a-f]+)\t/)).find(Boolean);
  if (id) return id[1].length === 64 ? 'sha256' : 'sha1';
  const r = spawnSync('git', ['ls-remote', '--', url], { cwd: root, env: { ...env(), GIT_TRACE_PACKET: '1' }, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000 });
  if (r.status !== 0) return null;
  const said = (r.stderr || '').match(/\bobject-format=(sha1|sha256)\b/);
  return said ? said[1] : 'sha1';
}

// Does the repository exist on the host, does it have commits, which branch is its default and which hash algorithm
// it uses.
function probe(root, url) {
  const r = run(root, ['ls-remote', '--symref', '--', url], 60000);
  if (r.status !== 0) return { exists: false, why: reason(r).split(' | ')[0] };
  const rows = r.stdout.split('\n').filter(Boolean);
  const head = rows.map((row) => row.match(/^ref: refs\/heads\/(\S+)\tHEAD$/)).find(Boolean);
  return { exists: true, empty: rows.every((row) => row.startsWith('ref: ')), branch: head ? head[1] : null, format: remoteFormat(root, url, rows) };
}

// What sits where a repository should be: 'missing', 'empty' (a folder with nothing), 'git' or 'other'.
function folder(dir) {
  let stat;
  try { stat = fs.lstatSync(dir); } catch { return 'missing'; }
  if (!stat.isDirectory()) return 'other';
  if (!fs.readdirSync(dir).length) return 'empty';
  const top = fs.existsSync(path.join(dir, '.git')) && ask(dir, 'rev-parse', '--show-toplevel');
  return top && fs.realpathSync(top) === fs.realpathSync(dir) ? 'git' : 'other';
}

// Whether a file has something that is not committed: modified, staged or never added.
const dirty = (dir, file) => Boolean(ask(dir, 'status', '--porcelain', '--untracked-files=all', '--', file));

const originOf = (dir) => ask(dir, 'config', '--get', 'remote.origin.url') || null;
const currentBranch = (dir) => ask(dir, 'symbolic-ref', '--quiet', '--short', 'HEAD');
const defaultBranch = (dir) => {
  const ref = ask(dir, 'symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD');
  return ref ? ref.replace(/^origin\//, '') : null;
};
const headCommit = (dir) => ask(dir, 'rev-parse', '--verify', '--quiet', 'HEAD');
const unpublished = (dir, ...refs) => Number(ask(dir, 'rev-list', '--count', ...refs, '--not', '--remotes=origin') || 0);

// The folders registered in .gitmodules, as it is on disk or as a ref has it.
function submodules(root, ref) {
  const from = ref ? ['--blob', `${ref}:.gitmodules`] : ['--file', '.gitmodules'];
  const out = ask(root, 'config', ...from, '--get-regexp', '^submodule\\..*\\.path$');
  return new Set((out || '').split('\n').filter(Boolean).map((row) => row.slice(row.indexOf(' ') + 1)));
}
// The commit a repository records for a folder: in HEAD, or in the index.
function gitlink(root, where, rel) {
  const out = where === 'index' ? ask(root, 'ls-files', '--stage', '--', rel) : ask(root, 'ls-tree', where, '--', rel);
  const found = (out || '').match(/^160000 (?:commit )?([0-9a-f]+)/);
  return found ? found[1] : null;
}

module.exports = {
  Failure, run, git, ask, show, reason, isLocal, absolute, ownerAndName, sibling, host, sameAddress, choosesHash,
  objectFormat, probe, folder, dirty, originOf, currentBranch, defaultBranch, headCommit, unpublished, submodules, gitlink,
};
