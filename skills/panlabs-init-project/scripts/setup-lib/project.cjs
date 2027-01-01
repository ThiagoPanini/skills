// The project as the commands see it: repos.yaml of the principal, plus the addresses that follow from its origin.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { read } = require('./repos.cjs');
const git = require('./git.cjs');

class InputError extends Error {
  constructor(errors) {
    super(errors.join('\n'));
    this.errors = errors;
  }
}

// The root has to be the top of a git repository that holds repos.yaml. Returns the parsed file.
function open(root) {
  let top = null;
  try { top = git.ask(root, 'rev-parse', '--show-toplevel'); } catch { /* not a folder */ }
  if (!top || !fs.existsSync(root) || fs.realpathSync(top) !== fs.realpathSync(root)) throw new InputError([`${root} não é a raiz de um repositório git; rode na raiz do repositório principal ou passe o caminho dela`]);
  const file = path.join(root, 'repos.yaml');
  if (!fs.existsSync(file)) throw new InputError([`não há repos.yaml em ${root}`]);
  const { errors, config } = read(fs.readFileSync(file, 'utf8'));
  if (errors.length) throw new InputError(errors);
  return config;
}

function load(root) {
  const config = open(root);
  const origin = git.originOf(root);
  const from = origin ? git.ownerAndName(origin) : null;
  const entries = config.repos.filter((r) => r.path !== '.');
  const derived = entries.filter((r) => !r.url);
  if (derived.length && !from) {
    const names = derived.map((r) => r.name).join(', ');
    throw new InputError([origin
      ? `não dá para tirar o endereço dos repositórios do \`origin\` do principal (${origin}); ponha \`url\` em: ${names}`
      : `o principal não tem \`origin\`, então não dá para saber o endereço de ${names}; faça \`git remote add origin <endereço>\` ou ponha \`url\` em cada um`]);
  }
  const children = entries.map((repo) => {
    const ownerMatches = from && from.owner.toLowerCase() === config.owner.toLowerCase();
    return {
      ...repo,
      url: git.absolute(root, repo.url || git.sibling(origin, config.owner, repo.name)),
      submoduleUrl: repo.url || (ownerMatches ? `../${repo.name}.git` : `../../${config.owner}/${repo.name}.git`),
    };
  });
  return {
    root,
    config,
    origin,
    format: git.objectFormat(root),
    children,
    code: config.repos.find((r) => r.path === '.') || null,
    multi: children.length > 0,
    layout: children.length ? config.link : 'single',
    github: origin ? /github/i.test(git.host(origin)) : false,
    tracker: from ? `${from.owner}/${from.name}` : `${config.owner}/${config.umbrella}`,
  };
}

// Why a child cannot be worked on yet, or null. A repository born from a template exists before its content arrives:
// until then it has not been born, or the setup would start a history of its own that diverges from the template's.
function notBorn(child, remote) {
  if (!remote.exists) return `não existe no host, ou não dá para alcançar (${child.url})`;
  if (remote.empty && child.template) return `existe no host, mas o conteúdo do template ${child.template} ainda não chegou (${child.url})`;
  return null;
}

// Why a repository with this hash algorithm cannot be a submodule of the principal, or null. git refuses to link two
// algorithms, and a repository never changes its own. With clones there is nothing to refuse: each keeps its own.
function otherHash(project, format) {
  if (project.config.link !== 'submodule' || !format || format === project.format) return null;
  return `usa ${format}, e o principal usa ${project.format}: o git não liga como submódulo um repositório de outro algoritmo de hash, e o algoritmo não muda depois que o repositório nasce. Leve ao dono: recriar o repositório com ${project.format}, ou trocar \`link\` para clone no repos.yaml`;
}

// Children in the order they are delivered: whoever is waited for comes first.
function deliveryOrder(project) {
  const byName = new Map(project.config.repos.map((r) => [r.name, r]));
  const seen = new Set();
  const out = [];
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    byName.get(name).after.forEach(visit);
    const child = project.children.find((c) => c.name === name);
    if (child) out.push(child);
  };
  project.config.repos.forEach((r) => visit(r.name));
  return out;
}

// The five triage labels of the tracker, as the triage labels model names them: name, description, colour.
const LABELS = [
  ['needs-triage', 'Mantenedor precisa avaliar', 'fbca04'],
  ['needs-info', 'Aguardando informação de quem reportou', 'd876e3'],
  ['ready-for-agent', 'Especificada; pronta para um agente AFK', '0e8a16'],
  ['ready-for-human', 'Requer implementação humana', '1d76db'],
  ['wontfix', 'Não será tratada', 'ffffff'],
];

// The labels the tracker has now, as {list}, or {why} when they cannot be read. It is the only thing the setup ever
// asks gh.
function trackerLabels(project) {
  if (!project.github) return { why: '' };
  const r = spawnSync('gh', ['label', 'list', '--repo', project.tracker, '--json', 'name,description,color', '--limit', '200'], { encoding: 'utf8', timeout: 60000 });
  if (r.error) return { why: ' (sem o gh)' };
  let list;
  try { list = JSON.parse(r.stdout); } catch { list = null; }
  if (r.status !== 0 || !Array.isArray(list)) return { why: ` (o gh falhou: ${(r.stderr || '').trim().split('\n')[0]})` };
  return { list };
}

const shq = (s) => (/^[A-Za-z0-9_/.:@=+,-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`);

module.exports = { InputError, LABELS, open, load, notBorn, otherHash, deliveryOrder, trackerLabels, shq };
