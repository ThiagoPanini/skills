// `check` verifies the result in text, one line per item, each starting with ok, falha, aviso or pendência. It changes
// nothing. A «pendência» is what is still to happen: a gate to be written, commits to be published, labels not seen, a
// repository not born or not applied. Only a repository not born or not applied, which leaves the setup unfinished,
// changes the exit code.
'use strict';
const fs = require('fs');
const path = require('path');
const git = require('./git.cjs');
const docs = require('./documents.cjs');
const { LABELS, notBorn, otherHash, trackerLabels } = require('./project.cjs');

const SEED = 'Ainda não há gate neste repositório';

// The documents of one repository: block, files that have to be there and what is still to commit.
function documents(name, dir, list, say) {
  const kept = list.filter((doc) => doc.file !== 'AGENTS.md' && doc.file !== '.gitignore');
  const agents = docs.readNow(dir, 'AGENTS.md');
  const present = agents !== null && docs.locate(agents) !== null;
  const same = present && list.find((doc) => doc.file === 'AGENTS.md').blockOnly(agents) === agents;
  say(same ? 'ok' : 'falha', `${name}: bloco do AGENTS.md ${same ? 'em dia' : present ? 'diferente do que o repos.yaml gera' : 'ausente'}`);
  for (const { file } of kept) {
    const now = docs.readNow(dir, file);
    if (now === null) say('falha', `${name}: falta ${file}`);
    else if (file === 'CLAUDE.md' && !now.includes('AGENTS.md') && !linksToAgents(path.join(dir, file))) say('aviso', `${name}: CLAUDE.md não cita o AGENTS.md`);
    else say('ok', `${name}: ${file}`);
  }
  const ignore = list.find((doc) => doc.file === '.gitignore');
  if (ignore) {
    const now = docs.readNow(dir, '.gitignore');
    say(ignore.next(now) === now ? 'ok' : 'falha', `${name}: linhas do .gitignore`);
  }
  if (agents !== null && agents.includes(SEED)) say('pendência', `${name}: gate: pendente`);
}

const linksToAgents = (file) => fs.lstatSync(file).isSymbolicLink() && path.basename(fs.readlinkSync(file)) === 'AGENTS.md';

function committed(name, pending, say) {
  say(pending.length ? 'falha' : 'ok', `${name}: ${pending.length ? `mudança do setup sem commit (${pending.join(', ')}); rode o apply` : 'nada do setup sem commit'}`);
}

function toPublish(name, dir, say) {
  const n = git.headCommit(dir) ? git.unpublished(dir, 'HEAD', '--branches') : 0;
  say(n ? 'pendência' : 'ok', `${name}: a publicar: ${n === 0 ? 'nada' : n === 1 ? '1 commit local' : `${n} commits locais`}`);
}

function child(project, repo, say) {
  const { root, config } = project;
  const { name } = repo;
  const remote = git.probe(root, repo.url);
  const why = notBorn(repo, remote);
  if (why) say.unfinished(`${name}: ${why}`);
  else say('ok', `${name}: existe no host`);
  const dir = path.join(root, repo.path);
  const state = git.folder(dir);
  const registered = git.submodules(root).has(repo.path);
  // with the host out of reach, what is already here is still checked
  if (why && state !== 'git') return undefined;
  if (state === 'other') return say('falha', `${name}: ${repo.path}/ existe e não é um repositório git`);
  if (state !== 'git') {
    if (registered) return say('falha', `${name}: ligado, mas ${repo.path}/ está vazia (git submodule update --init ${repo.path})`);
    const other = otherHash(project, remote.format);
    if (other) return say('falha', `${name}: ${other}`);
    return say.unfinished(`${name}: ainda não aplicado (rode o setup apply)`);
  }
  say('ok', `${name}: presente em ${repo.path}/`);
  const origin = git.originOf(dir);
  const matches = Boolean(origin) && git.sameAddress(origin, dir, repo.url, root);
  say(matches ? 'ok' : 'falha', `${name}: origin ${matches ? 'confere' : `é ${origin || 'nenhum'}, e o esperado é ${repo.url}`}`);
  const link = git.gitlink(root, 'index', repo.path);
  const here = git.objectFormat(dir);
  if (remote.format && here !== remote.format) say('falha', `${name}: ${repo.path}/ usa ${here} aqui, e o repositório usa ${remote.format} no host; o host recusaria um push desta pasta`);
  if (config.link === 'submodule') {
    const absorbed = fs.lstatSync(path.join(dir, '.git')).isFile();
    const problem = otherHash(project, here) || (!registered ? 'não está em .gitmodules' : !link ? 'sem o ponteiro no principal' : absorbed ? '' : 'o git dele não foi absorvido pelo principal');
    say(problem ? 'falha' : 'ok', `${name}: ${problem || 'ligado como submódulo'}`);
  } else {
    const ignored = git.run(root, ['check-ignore', '--quiet', '--', repo.path]).status === 0;
    const problem = registered || link ? 'está registrado como submódulo, e `link` é clone' : ignored ? '' : 'o git do principal não ignora a pasta';
    say(problem ? 'falha' : 'ok', `${name}: ${problem || 'clone ignorado pelo principal'}`);
  }
  const list = docs.childDocs(project, repo, new Map());
  documents(name, dir, list, say);
  committed(name, docs.uncommitted(dir, list), say);
  toPublish(name, dir, say);
}

function principal(project, say) {
  const { root, config } = project;
  const list = docs.principalDocs(project, new Map());
  documents(config.umbrella, root, list, say);
  const pending = new Set(docs.uncommitted(root, list));
  if (config.link === 'submodule') {
    project.children.filter((c) => git.folder(path.join(root, c.path)) === 'git')
      .forEach((c) => docs.linkPending(root, c).forEach((p) => pending.add(p)));
  }
  committed(config.umbrella, [...pending], say);
  if (config.link === 'submodule') {
    const missing = new Set(docs.missingConfig(root).map(([key]) => key));
    docs.CONFIG.forEach(([key, value]) => say(missing.has(key) ? 'aviso' : 'ok', `${config.umbrella}: ${missing.has(key) ? `falta git config ${key} ${value} neste clone; rode o apply` : `git config ${key}=${value}`}`));
  }
  [docs.briefWarning(root), ...docs.staleLayouts(project)].filter(Boolean).forEach((line) => say('aviso', line));
  toPublish(config.umbrella, root, say);
}

function labels(project, say) {
  const { list, why } = trackerLabels(project);
  if (!list) return say('pendência', `etiquetas: não conferido${why}`);
  const names = list.map((label) => label.name);
  const missing = LABELS.map(([name]) => name).filter((name) => !names.includes(name));
  if (missing.length) return say('aviso', `etiquetas: faltam em ${project.tracker}: ${missing.join(', ')}`);
  return say('ok', `etiquetas: as cinco estão em ${project.tracker}`);
}

// Without --all, what is right is only counted: the answer stays short, and what needs a look is not buried.
function check(project, options = {}) {
  const count = { falha: 0, aviso: 0, pendência: 0 };
  let unfinished = 0;
  let right = 0;
  const say = (kind, line) => {
    if (kind in count) count[kind]++;
    else right++;
    if (kind !== 'ok' || options.all) console.log(`${kind.padEnd(10)}${line}`);
  };
  say.unfinished = (line) => { unfinished++; say('pendência', line); };
  // a repository that cannot be read is a failure of its own, and the others are still checked
  const guard = (name, work) => {
    try { work(); } catch (e) {
      if (!(e instanceof git.Failure) && !e.code) throw e;
      say('falha', `${name}: ${e.message}`);
    }
  };
  say('ok', 'repos.yaml válido');
  project.children.forEach((repo) => guard(repo.name, () => child(project, repo, say)));
  guard(project.config.umbrella, () => principal(project, say));
  labels(project, say);
  if (!options.all) console.log(`${'ok'.padEnd(10)}${right} ${right === 1 ? 'item certo' : 'itens certos'} (--all mostra cada um)`);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return {
    code: count.falha ? 1 : unfinished ? 3 : 0,
    verdict: `${plural(count.falha, 'falha')}, ${plural(count.aviso, 'aviso')}, ${plural(count.pendência, 'pendência')}`,
  };
}

module.exports = { check };
