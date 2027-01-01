// `plan` says what exists and what apply would do; `wait` waits for the repositories to be born. Neither changes a thing.
'use strict';
const path = require('path');
const git = require('./git.cjs');
const docs = require('./documents.cjs');
const { LABELS, notBorn, otherHash, trackerLabels, shq } = require('./project.cjs');

const VIA = { direct: 'por comando direto', request: 'por pedido em outro repositório', hand: 'pela mão de outra pessoa' };
const quote = (s) => `'${s.replace(/'/g, "'\\''")}'`;
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// What has to be done, outside the setup, for a repository to be born.
function howBorn(project, child) {
  const { create, owner } = project.config;
  if (create.via === 'request') {
    const template = child.template ? ` (template ${child.template})` : '';
    const lines = [`abra o pedido de ${child.name}${template} em ${create.at}, pelo formulário daquele repositório; antes, procure um pedido aberto com o mesmo nome`];
    if (project.github) lines.push(`gh issue list --repo ${shq(create.at)} --search ${quote(`${child.name} in:title`)} --state open`);
    return lines;
  }
  if (create.via === 'hand') return [`peça o repositório ${child.name} a quem cria os repositórios aqui`];
  if (!project.github) return [`crie ${child.url} pelo meio que este lugar usa`];
  const description = Array.from(child.purpose).slice(0, 350).join('');
  const template = child.template ? ` --template ${shq(child.template)}` : '';
  // a submodule has to be born with the algorithm of the principal; where the host lets one choose, the command says it
  const hash = project.config.link === 'submodule' && git.choosesHash(project.origin) ? ` --hash-algorithm ${project.format}` : '';
  return [`gh repo create ${shq(`${owner}/${child.name}`)} --${child.visibility}${hash} --description ${quote(description)}${template}`];
}

function principalLines(project) {
  const { root, config } = project;
  try {
    const list = docs.principalDocs(project, new Map());
    const lines = docs.states(root, list).map(({ doc, now, next }) => {
      if (now === null) return `${doc.file}: será escrito`;
      if (doc.file === 'AGENTS.md') return `AGENTS.md: ${next === now ? 'o bloco gerado está em dia' : `o bloco gerado será ${docs.locate(now) ? 'atualizado' : 'acrescentado'}`}`;
      if (next !== now) return `${doc.file}: vai ganhar linhas`;
      return `${doc.file}: já está lá`;
    });
    if (config.link === 'submodule') {
      const missing = docs.missingConfig(root);
      lines.push(missing.length ? `git config deste clone: vai ligar ${missing.map(([key, value]) => `${key}=${value}`).join(' e ')}` : 'git config deste clone: já está ligado');
    }
    const held = docs.inTheWay(root, list);
    const registered = git.submodules(root);
    if (config.link === 'submodule' && git.dirty(root, '.gitmodules') && project.children.some((c) => !registered.has(c.path))) held.push('.gitmodules');
    if (held.length) lines.push(`apply vai recusar: ${docs.heldBy(held)}`);
    return lines;
  } catch (e) {
    if (!(e instanceof git.Failure) && !e.code) throw e;
    return [`apply vai recusar: ${e.message}`];
  }
}

function childAction(project, child, remote, state, registered) {
  const dir = path.join(project.root, child.path);
  const linking = project.config.link === 'submodule' && !registered ? ' e liga como submódulo' : '';
  const later = project.config.link === 'submodule' ? 'liga como submódulo' : 'põe a pasta no .gitignore do principal';
  if (!remote.exists) return `pula este repositório até ele existir. Quando existir: traz para ${child.path}/, escreve AGENTS.md, CLAUDE.md e CODING_STANDARDS.md, faz um commit local e ${later}`;
  if (notBorn(child, remote)) return 'pula este repositório até o conteúdo do template chegar';
  if (state === 'other') return `recusa: ${child.path}/ já existe e não é um repositório git`;
  const here = state === 'git' ? git.objectFormat(dir) : null;
  const other = otherHash(project, here || remote.format);
  if (other) return `recusa: ${child.name} ${other}`;
  if (here && remote.format && here !== remote.format) return `recusa: ${child.path}/ usa ${here} aqui, e ${child.name} usa ${remote.format} no host`;
  if (project.config.link === 'clone' && registered) return `recusa: ${child.path} está em .gitmodules, e \`link\` é clone`;
  if (state !== 'git') {
    if (registered) return 'baixa o submódulo e escreve o que faltar';
    if (remote.empty) return `cria o repositório aqui (branch main), escreve os documentos, faz um commit local${linking}`;
    return `clona, escreve os documentos no branch agent-setup (ou no de --branch), faz um commit local${linking}`;
  }
  const origin = git.originOf(dir);
  if (!origin || !git.sameAddress(origin, dir, child.url, project.root)) return `recusa: o origin de ${child.path}/ é ${origin || 'nenhum'}, e o esperado é ${child.url}`;
  try {
    const list = docs.childDocs(project, child, new Map());
    const held = docs.inTheWay(dir, list);
    if (held.length) return `recusa: ${docs.heldBy(held)}`;
    const write = docs.states(dir, list).filter((s) => s.next !== s.now).map((s) => s.doc.file);
    const steps = [];
    const onDefault = !remote.empty && git.currentBranch(dir) === (remote.branch || git.defaultBranch(dir) || 'main');
    const where = onDefault && docs.willCommit(dir, list) ? ' no branch agent-setup (ou no de --branch)' : '';
    if (write.length) steps.push(`escreve ${write.join(', ')}${where} e faz um commit local`);
    else if (docs.uncommitted(dir, list).length) steps.push('faz o commit que ficou faltando');
    if (linking) steps.push('liga como submódulo');
    return steps.join('; ') || 'nada a fazer';
  } catch (e) {
    if (!(e instanceof git.Failure) && !e.code) throw e;
    return `recusa: ${e.message}`;
  }
}

// The triage labels of the tracker: a command for each one that is missing, and a word on each one that is there in
// other words, because its command would change what the owner sees.
function labelLines(project) {
  const names = LABELS.map(([name]) => name);
  if (!project.github) return [`Etiquetas de triagem: crie ${names.join(', ')} pelo meio que este lugar usa, ou diga ao dono que elas ainda estão por criar.`];
  const command = ([name, description, color]) => `  gh label create ${name} --repo ${shq(project.tracker)} --description ${quote(description)} --color ${color} --force`;
  const { list, why } = trackerLabels(project);
  if (!list) return [`Etiquetas de triagem em ${project.tracker}, sem saber quais já existem${why}:`, ...LABELS.map(command)];
  const now = new Map(list.map((label) => [label.name, label]));
  const lines = [];
  const kept = [];
  for (const label of LABELS) {
    const [name, description, color] = label;
    const there = now.get(name);
    if (there && (there.description || '').trim() === description && (there.color || '').toLowerCase() === color) { kept.push(name); continue; }
    if (there) lines.push(`  ${name} já existe, com outra descrição ou outra cor («${(there.description || '').trim()}», ${there.color || 'sem cor'}): o comando abaixo troca as duas. Diga isso ao dono; sem o comando ela fica como está, e serve do mesmo jeito`);
    lines.push(command(label));
  }
  if (!lines.length) return [`Etiquetas de triagem em ${project.tracker}: as cinco já existem.`];
  if (kept.length) lines.push(`  já ${kept.length === 1 ? 'existe' : 'existem'}: ${kept.join(', ')}`);
  return [`Etiquetas de triagem em ${project.tracker}:`, ...lines];
}

function plan(project) {
  const { config, children, root } = project;
  const about = project.multi
    ? `${count(children.length, 'repositório de código', 'repositórios de código')} ${config.link === 'clone' ? 'em clones que o git do principal ignora' : 'ligados como submódulos'}; um repositório nasce ${VIA[config.create.via]}`
    : 'um repositório só, que guarda também o código';
  console.log(`Plano do setup de ${config.umbrella} (dono ${config.owner}): ${about}.`);
  console.log(`\nPrincipal (${config.umbrella}, tracker ${project.tracker})`);
  principalLines(project).forEach((line) => console.log(`  ${line}`));
  const brief = docs.briefWarning(root);
  if (brief) console.log(`  aviso: ${brief}`);

  const registered = git.submodules(root);
  let unborn = 0;
  for (const child of children) {
    const remote = git.probe(root, child.url);
    const state = git.folder(path.join(root, child.path));
    const linked = registered.has(child.path);
    console.log(`\n${child.name} em ${child.path}/`);
    console.log(`  endereço: ${child.url}`);
    const content = remote.empty ? (child.template ? `mas o conteúdo do template ${child.template} ainda não chegou` : 'ainda sem commits') : 'com commits';
    console.log(`  no host: ${remote.exists ? `existe, ${content}` : `não existe, ou não dá para alcançar (${remote.why})`}`);
    const here = state === 'git' ? `presente, ${linked ? 'ligado como submódulo' : config.link === 'clone' ? 'clone comum' : 'ainda sem ligação'}`
      : state === 'other' ? 'há outra coisa nessa pasta' : linked ? 'ligado como submódulo, mas a pasta está vazia' : 'ainda não está';
    console.log(`  aqui: ${here}`);
    console.log(`  apply: ${childAction(project, child, remote, state, linked)}`);
    if (notBorn(child, remote)) {
      unborn++;
      console.log(`  visibilidade: ${child.visibility}`);
      if (config.link === 'submodule') console.log(`  algoritmo de hash: ${project.format}, o do principal (um submódulo não pode ter outro, e ele não muda depois)`);
    }
    if (!remote.exists) howBorn(project, child).forEach((line, i) => console.log(i ? `    ${line}` : `  como nasce: ${line}`));
  }

  labelLines(project).forEach((line, i) => console.log(i ? line : `\n${line}`));
  console.log('\nNada é enviado: o setup não faz push nem cria repositório.');
  return { code: 0, verdict: unborn ? `plano pronto; ${count(unborn, 'repositório ainda por nascer', 'repositórios ainda por nascer')}.` : 'plano pronto; nada falta nascer.' };
}

const sleep = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(0, ms)); };

function wait(project, { minutes, every }) {
  const end = Date.now() + minutes * 60000;
  let missing = project.children;
  let said = 0;
  const empty = new Set(); // there, and still without what the template puts in it
  for (;;) {
    missing = missing.filter((child) => {
      const remote = git.probe(project.root, child.url);
      const why = notBorn(child, remote);
      if (!why) console.log(`apareceu: ${child.name} (${child.url})`);
      else if (remote.exists && !empty.has(child.name)) {
        empty.add(child.name);
        console.log(`${child.name}: ${why}`);
      }
      return Boolean(why);
    });
    const names = missing.map((c) => (empty.has(c.name) ? `${c.name} (sem o conteúdo do template)` : c.name)).join(', ');
    if (!missing.length) return { code: 0, verdict: 'todos os repositórios existem.' };
    if (Date.now() >= end) return { code: 3, verdict: `o tempo acabou; ainda faltam: ${names}.` };
    if (Date.now() - said >= 60000) {
      console.log(`esperando: ${names} (mais ${Math.ceil((end - Date.now()) / 60000)} min no máximo)`);
      said = Date.now();
    }
    sleep(Math.min(every * 1000, end - Date.now()));
  }
}

module.exports = { plan, wait, howBorn };
