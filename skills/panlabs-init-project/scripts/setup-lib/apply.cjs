// `apply` links the code repositories to the principal, writes the agent documents and, with submodules, turns on two
// git settings of the principal. It commits only here on this machine. It never pushes, never creates a repository on
// a host, never deletes or overwrites a folder and never writes over work that was not committed.
'use strict';
const fs = require('fs');
const path = require('path');
const git = require('./git.cjs');
const docs = require('./documents.cjs');
const { notBorn, otherHash, deliveryOrder, shq } = require('./project.cjs');

// Makes the folder of a child a repository that is here: from the submodule record, born here, or cloned.
function bring(project, child, remote, registered, did) {
  const { root } = project;
  const dir = path.join(root, child.path);
  const state = git.folder(dir);
  if (state === 'other') throw new git.Failure(`${child.path}/ já existe e não é um repositório git; o setup não apaga nem sobrescreve nada. Tire de lá o que está na pasta e rode de novo`);
  if (state !== 'git') {
    if (registered) {
      git.git(root, 'submodule', '--quiet', 'update', '--init', '--', child.path);
      did('submódulo baixado');
    } else if (remote.empty) {
      // born with the algorithm of the host, whatever this machine would choose: the host refuses a push in another
      git.git(root, 'init', '--quiet', '-b', 'main', `--object-format=${remote.format || project.format}`, '--', child.path);
      git.git(dir, 'remote', 'add', 'origin', child.url);
      did('repositório criado aqui, porque o do host está vazio');
    } else {
      git.git(root, 'clone', '--quiet', '--', child.url, child.path);
      did('clonado');
    }
  }
  const origin = git.originOf(dir);
  if (!origin || !git.sameAddress(origin, dir, child.url, root)) throw new git.Failure(`o origin de ${child.path}/ é ${origin || 'nenhum'}, e o esperado é ${child.url}; acerte o origin ou o repos.yaml`);
  const here = git.objectFormat(dir);
  if (remote.format && here !== remote.format) throw new git.Failure(`${child.path}/ usa ${here} aqui, e ${child.name} usa ${remote.format} no host: o host recusaria um push desta pasta. O setup não apaga nada: leve ao dono o que há na pasta, e rode de novo quando ela sair do caminho`);
  const other = otherHash(project, here);
  if (other) throw new git.Failure(`${child.name} ${other}`);
  if (!remote.empty && !git.headCommit(dir)) throw new git.Failure(`${child.path}/ não tem nenhum commit aqui, mas o do host tem; faça o checkout da branch principal (git -C ${child.path} pull origin ${remote.branch || 'main'}) e rode de novo`);
  return dir;
}

// What the setup wrote is committed, with what an earlier run wrote and could not commit. What it wrote was clean
// before, or was not there, so no work of the owner goes along.
const toCommit = (dir, list, written) => [...new Set([...written, ...docs.uncommitted(dir, list)])];

// The documents of a child and their commit. In a repository that already has history on the host, never on its
// default branch; and not at all over uncommitted work.
function writeChild(project, child, dir, remote, options, did) {
  const list = docs.childDocs(project, child, options.standards);
  let change = null; // the switch to the setup branch, when it takes one
  if (!remote.empty && docs.willCommit(dir, list)) {
    const now = git.currentBranch(dir);
    if (now === null || now === (remote.branch || git.defaultBranch(dir) || 'main')) {
      // the branch may be here, or only on the host, from a run on another machine
      const { branch } = options;
      const has = (ref) => git.ask(dir, 'rev-parse', '--verify', '--quiet', ref) !== null;
      const local = has(`refs/heads/${branch}`);
      const ref = local ? `refs/heads/${branch}` : has(`refs/remotes/origin/${branch}`) ? `refs/remotes/origin/${branch}` : null;
      if (ref && docs.refHasAll(dir, list, ref)) return did(`os documentos já estão no branch ${branch}; nada escrito`);
      change = local ? [branch] : ['-c', branch, ...(ref ? ['--track', `origin/${branch}`] : [])];
    }
  }
  const held = docs.inTheWay(dir, list);
  if (held.length) throw new git.Failure(docs.heldBy(held));
  if (change) {
    git.git(dir, 'switch', '--quiet', ...change);
    did(`no branch ${options.branch}`);
  }
  const written = docs.write(dir, list);
  if (written.length) did(`escrito: ${written.join(', ')}`);
  if (docs.commit(dir, toCommit(dir, list, written), docs.CHILD_MESSAGE)) did(`commit local «${docs.CHILD_MESSAGE}»`);
}

// `principal` holds what is in the way of writing in the principal, and linking is writing in it.
function applyChild(project, child, options, principal, did) {
  const { root, config } = project;
  const remote = git.probe(root, child.url);
  const why = notBorn(child, remote);
  if (why) {
    did(`pendente: ${why}`);
    return 'pending';
  }
  const registered = git.submodules(root).has(child.path);
  if (config.link === 'clone' && registered) throw new git.Failure(`${child.path} está em .gitmodules, mas \`link\` é clone; tire o submódulo à mão (git rm --cached ${child.path} e a seção dele em .gitmodules) e rode de novo`);
  // said before anything is brought: a folder born for a repository that can never be linked would only be in the way
  const other = otherHash(project, remote.format);
  if (other && git.folder(path.join(root, child.path)) !== 'git') throw new git.Failure(`${child.name} ${other}`);
  const dir = bring(project, child, remote, registered, did);
  writeChild(project, child, dir, remote, options, did);
  let added = false;
  if (config.link === 'submodule') {
    if (!registered && principal.gitmodules) principal.held.add('.gitmodules');
    if (principal.held.size) {
      if (!registered) did('ainda não ligado: o principal tem mudança sem commit (veja nele)');
      return 'done';
    }
    if (!registered) {
      // a pointer left behind with no registration makes git refuse the add
      if (git.gitlink(root, 'index', child.path)) git.git(root, 'update-index', '--force-remove', '--', child.path);
      git.git(root, 'submodule', '--quiet', 'add', '--', child.submoduleUrl, child.path);
      did(`ligado como submódulo (${child.submoduleUrl})`);
      added = true;
    }
    const own = path.join(dir, '.git');
    if (fs.statSync(own).isDirectory()) git.git(root, 'submodule', 'absorbgitdirs', '--', child.path);
  }
  return added ? 'added' : 'done';
}

// What is in the way in the principal before anything is linked: linking already writes in it.
function inPrincipal(project, options) {
  const { root, config } = project;
  let held = [];
  try {
    held = docs.inTheWay(root, docs.principalDocs(project, options.standards));
  } catch (e) {
    if (!(e instanceof git.Failure) && !e.code) throw e; // said when the turn of the principal comes
  }
  return { held: new Set(held), gitmodules: config.link === 'submodule' && git.dirty(root, '.gitmodules') };
}

function applyPrincipal(project, linked, principal, options, did) {
  const { root, config } = project;
  const list = docs.principalDocs(project, options.standards);
  docs.inTheWay(root, list).forEach((file) => principal.held.add(file));
  if (principal.held.size) throw new git.Failure(docs.heldBy([...principal.held]));
  if (config.link === 'submodule') {
    for (const [key, value] of docs.missingConfig(root)) {
      git.git(root, 'config', key, value);
      did(`git config ${key} ${value}`);
    }
  }
  const written = docs.write(root, list);
  if (written.length) did(`escrito: ${written.join(', ')}`);
  const paths = new Set(toCommit(root, list, written));
  // what this run registered, and what an earlier one left to commit
  if (config.link === 'submodule') {
    linked.forEach(({ child, added }) => [...(added ? ['.gitmodules', child.path] : []), ...docs.linkPending(root, child)].forEach((p) => paths.add(p)));
  }
  if (docs.commit(root, [...paths], docs.PRINCIPAL_MESSAGE)) did(`commit local «${docs.PRINCIPAL_MESSAGE}»`);
}

// The pushes the owner may run later: printed, never run.
function pushes(project, branch) {
  const lines = [];
  for (const child of deliveryOrder(project)) {
    const dir = path.join(project.root, child.path);
    if (git.folder(dir) !== 'git') continue;
    const branches = new Set([git.currentBranch(dir), branch]);
    for (const name of branches) {
      if (name && git.ask(dir, 'rev-parse', '--verify', '--quiet', `refs/heads/${name}`) !== null && git.unpublished(dir, name)) lines.push(`git -C ${shq(child.path)} push -u origin ${shq(name)}`);
    }
  }
  const own = git.currentBranch(project.root);
  if (project.origin && own && git.headCommit(project.root) && git.unpublished(project.root, own)) lines.push(`git push -u origin ${shq(own)}`);
  return lines;
}

function apply(project, options) {
  const failed = [];
  const pending = [];
  const linked = [];
  // Runs one repository and prints what was done in it; a failure does not stop the others.
  const report = (title, name, work) => {
    console.log(`\n${title}`);
    let lines = 0;
    const did = (line) => { lines++; console.log(`  - ${line}`); };
    try {
      const result = work(did);
      if (!lines) did('nada a fazer');
      return result || 'done';
    } catch (e) {
      // e.code: the disk said no (permissions, a file where a folder should be)
      if (!(e instanceof git.Failure) && !e.code) throw e;
      failed.push(name);
      console.log(`  erro: ${e.message}`);
      return 'failed';
    }
  };

  const principal = inPrincipal(project, options);
  for (const child of project.children) {
    const result = report(`${child.name} em ${child.path}/`, child.name, (did) => applyChild(project, child, options, principal, did));
    if (result === 'pending') pending.push(child.name);
    if (result === 'done' || result === 'added') linked.push({ child, added: result === 'added' });
  }
  report(`principal (${project.config.umbrella})`, 'principal', (did) => applyPrincipal(project, linked, principal, options, did));

  const lines = pushes(project, options.branch);
  if (lines.length) {
    console.log('\nO setup não faz push. Para publicar, quando quiser, nesta ordem:');
    lines.forEach((line) => console.log(`  ${line}`));
  } else console.log('\nNada a publicar.');
  docs.staleLayouts(project).forEach((line) => console.log(`aviso: ${line}`));
  if (git.ask(project.root, 'status', '--porcelain', '--', 'repos.yaml')) console.log('aviso: o repos.yaml tem mudança sem commit; o setup não faz commit dele');

  if (failed.length) return { code: 1, verdict: `falhou em: ${failed.join(', ')}${pending.length ? `; ainda não nasceram: ${pending.join(', ')}` : ''}.` };
  if (pending.length) return { code: 3, verdict: `aplicado o que dava; ainda não nasceram: ${pending.join(', ')}.` };
  return { code: 0, verdict: 'aplicado.' };
}

module.exports = { apply };
