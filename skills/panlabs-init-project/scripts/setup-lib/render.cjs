// Fills the models of assets/setup with what repos.yaml says.
'use strict';
const fs = require('fs');
const path = require('path');
const { defaultBranch, folder } = require('./git.cjs');
const { shq } = require('./project.cjs');

const ASSETS = path.join(__dirname, '..', '..', 'assets', 'setup');
// A model is `<name>.tmpl`: the extension keeps it from being read as a document of the skill itself.
const model = (name) => fs.readFileSync(path.join(ASSETS, `${name}.tmpl`), 'utf8');

// {{KEY}} takes the value of KEY; {{#KEY}}…{{/KEY}} stays only when that value is not empty. A tag that is alone on
// its line takes the line with it.
function render(template, values) {
  const need = (key) => {
    if (!Object.prototype.hasOwnProperty.call(values, key)) throw new Error(`modelo com uma marca que o setup não conhece: {{${key}}}`);
    return String(values[key]);
  };
  let out = template.replace(/\r\n/g, '\n').replace(/^[ \t]*(\{\{[#/][^{}\n]*\}\})[ \t]*\n/gm, '$1');
  for (let before = null; before !== out;) {
    before = out;
    out = out.replace(/\{\{#([^{}\n]*)\}\}((?:(?!\{\{#)[\s\S])*?)\{\{\/\1\}\}/g, (_, key, body) => (need(key) ? body : ''));
  }
  const open = out.match(/\{\{[#/][^{}\n]*\}\}/);
  if (open) throw new Error(`modelo com um bloco sem par: ${open[0]}`);
  out = out.replace(/\{\{([^{}\n]*)\}\}/g, (_, key) => need(key));
  return `${out.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '')}\n`;
}

const code = (s) => `\`${s}\``;
const folderName = (p) => (p === '.' ? '.' : `${p}/`);
const cell = (s) => String(s).replace(/\|/g, '\\|');
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
const andList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}` : items[0]);
const partsOf = (repo) => repo.parts || [{ path: '.', kind: repo.kind, stack: repo.stack }];
const partsTable = (repo) => table(['Pasta', 'O que é', 'Stack'], partsOf(repo).map((p) => [code(folderName(p.path)), p.kind === 'infra' ? 'infraestrutura' : 'aplicação', cell(p.stack)]));

function repoTable(config) {
  return table(['Pasta', 'Repositório', 'O que entrega', 'Stack', 'Depois de'], config.repos.map((r) => [
    code(folderName(r.path)), code(r.name), cell(r.purpose), cell([...new Set(partsOf(r).map((p) => p.stack))].join(', ')),
    r.after.length ? r.after.map(code).join(', ') : '—',
  ]));
}

// The commands that rebuild the working folders in a new clone of the principal.
function freshClone(project) {
  if (project.config.link === 'clone') return project.children.map((c) => `git clone ${shq(c.url)} ${shq(c.path)}`).join('\n');
  const branchOf = (c) => {
    const dir = path.join(project.root, c.path);
    return (folder(dir) === 'git' && defaultBranch(dir)) || 'main';
  };
  return [
    'git submodule update --init',
    ...project.children.map((c) => `git -C ${shq(c.path)} switch ${shq(branchOf(c))}`),
    'git config diff.submodule diff',
    'git config push.recurseSubmodules check',
  ].join('\n');
}

function principalBlock(project) {
  const { config, multi } = project;
  const infra = ((project.code && project.code.parts) || []).find((p) => p.kind === 'infra');
  return render(model(multi ? 'principal.block.md' : 'single.block.md'), {
    PROJECT: config.umbrella,
    TRACKER: project.tracker,
    MULTI: multi ? 'sim' : '',
    LINK_SENTENCE: config.link === 'clone' ? 'clonados em pastas que o git deste repositório ignora' : 'ligados como submódulos',
    REPO_TABLE: repoTable(config),
    FRESH_CLONE: multi ? freshClone(project) : '',
    PARTS_TABLE: project.code ? partsTable(project.code) : '',
    INFRA_PART: infra ? folderName(infra.path) : '',
    // the principal holds code of its own besides the repositories in its folders
    OWN_CODE: multi && project.code ? 'sim' : '',
  });
}

function childBlock(project, child) {
  const { config } = project;
  const infra = config.repos.filter((r) => !r.parts && r.kind === 'infra').map((r) => r.name);
  let infraSentence = '';
  if (infra.includes(child.name)) infraSentence = '**Este é o repositório de infraestrutura do projeto.** Nenhum outro declara recurso de nuvem.';
  else if (infra.length) infraSentence = `**Este repositório não declara recurso de nuvem.** A infraestrutura do projeto mora em ${andList(infra.map(code))}.`;
  return render(model('child.block.md'), {
    PROJECT: config.umbrella,
    TRACKER: project.tracker,
    NAME: child.name,
    PATH: child.path,
    PURPOSE: child.purpose,
    STACK: child.parts ? '' : child.stack, // with parts, their table says it
    TEMPLATE: child.template || '',
    AFTER_SENTENCE: child.after.length ? `entrega depois de ${andList(child.after.map(code))}.` : 'não espera nenhum outro repositório.',
    INFRA_SENTENCE: infraSentence,
    PARTS_TABLE: child.parts ? partsTable(child) : '',
  });
}

// One bullet per stack of the repository; `standards` maps a stack, in lower case, to the skill that holds its standard.
function codingStandards(repo, standards) {
  const rows = partsOf(repo).map((p) => {
    const where = repo.parts ? ` (${code(folderName(p.path))})` : '';
    const skill = standards.get(p.stack.toLowerCase());
    return `- **${code(p.stack)}**${where}: ${skill ? `siga a skill ${code(skill)}, instalada neste ambiente. Carregue-a antes de criar, revisar ou mudar a forma de código.` : 'ainda sem padrão escrito.'}`;
  });
  return render(model('CODING_STANDARDS.md'), { STANDARDS_LIST: rows.join('\n') });
}

module.exports = { model, render, principalBlock, childBlock, codingStandards, partsOf };
