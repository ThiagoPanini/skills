// The files the setup keeps in each repository. A document is {file, next(now), mine(now)}: next says what the file
// has to be given what it is (null when it does not exist), and next(now) === now means there is nothing to do.
// With that, what still has to be written or committed is read from the disk and from git, never from a state file.
'use strict';
const fs = require('fs');
const path = require('path');
const git = require('./git.cjs');
const { model, render, principalBlock, childBlock, codingStandards } = require('./render.cjs');

const CHILD_MESSAGE = 'docs: add agent documents';
const PRINCIPAL_MESSAGE = 'chore: set up repositories and agent documents';
const START = '<!-- setup:start — bloco gerado pelo setup a partir do repos.yaml. Não edite aqui: mude o repos.yaml e rode o setup de novo. -->';
const END = '<!-- setup:end -->';
const SKILLS = /^## Agent skills\s*$/m;
const GATE = /^## Gate\s*$/m;
// What a clone of the principal does not carry, and the setup turns on where it runs with submodules.
const CONFIG = [['diff.submodule', 'diff'], ['push.recurseSubmodules', 'check']];
// Two documents say on their first line which shape of project they were written for.
const MARKED = ['docs/delivery.md', 'docs/agents/issue-tracker.md'];
const LAYOUT_MARK = /^\uFEFF?<!-- setup: (single|submodule|clone) -->/;
const LAYOUTS = { single: 'um repositório só', submodule: 'submódulos', clone: 'clones' };
// A heading of any level with exactly this text.
const PLACE = /^ {0,3}#{1,6}[ \t]+O que o lugar fixa(?:[ \t]+#+)?[ \t\r]*$/m;

// Where the generated block is, between the two marker lines.
function locate(text) {
  const starts = [...text.matchAll(/^<!-- setup:start\b.*$/gm)];
  const ends = [...text.matchAll(/^<!-- setup:end\b.*$/gm)];
  if (!starts.length && !ends.length) return null;
  if (starts.length !== 1 || ends.length !== 1 || ends[0].index < starts[0].index) throw new git.Failure('AGENTS.md: os marcadores setup:start e setup:end estão quebrados ou repetidos; deixe um par só e rode de novo');
  return { from: starts[0].index, to: ends[0].index + ends[0][0].length };
}

// Adds a piece at the end, after one blank line.
function join(text, piece, eol) {
  if (!text) return piece;
  if (/\n\r?\n$/.test(text)) return text + piece;
  return text + (text.endsWith('\n') ? eol : eol + eol) + piece;
}

// Only what is between the markers is ever replaced. The gate seed is added once, at the end.
function agents(now, { name, block, gate }) {
  const text = now ?? '';
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const at = locate(text);
  const outside = at ? text.slice(0, at.from) + text.slice(at.to) : text;
  const body = SKILLS.test(outside) ? `${block.split(SKILLS)[0].replace(/\n+$/, '')}\n` : block;
  const wrapped = `${START}\n${body}${END}`.replace(/\n/g, eol);
  let out;
  if (at) out = text.slice(0, at.from) + wrapped + text.slice(at.to);
  else if (now === null) out = `# ${name}\n\n${wrapped}\n`;
  else out = join(text, wrapped + eol, eol);
  if (gate && !GATE.test(out)) out = join(out, gate.replace(/\r?\n/g, eol), eol);
  return out;
}

const agentsDoc = (name, block, gate) => ({
  file: 'AGENTS.md',
  next: (now) => agents(now, { name, block, gate }),
  // the same without the gate seed, to check the block alone
  blockOnly: (now) => agents(now, { name, block, gate: null }),
  mine: () => true,
});
// Written only when absent. mine() tells the setup's own file, still to be committed, from one the owner wrote.
const once = (file, text, mine) => ({ file, next: (now) => now ?? text, mine: mine || ((now) => now === text) });
const sameButBullets = (text) => {
  const bare = (s) => s.replace(/^- .*(\r?\n|$)/gm, '');
  return (now) => bare(now) === bare(text);
};
const ignoreDoc = (wanted) => ({
  file: '.gitignore',
  mine: () => true,
  next: (now) => {
    const text = now ?? '';
    const have = new Set(text.split(/\r?\n/).map((line) => line.trim()));
    const missing = wanted.filter((line) => !have.has(line));
    if (!missing.length) return now;
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    return text + (text && !text.endsWith('\n') ? eol : '') + missing.join(eol) + eol;
  },
});

function codeDocs(name, block, repo, standards) {
  const standardsText = codingStandards(repo, standards);
  return [
    agentsDoc(name, block, model('gate.seed.md')),
    once('CLAUDE.md', '@AGENTS.md\n'),
    once('CODING_STANDARDS.md', standardsText, sameButBullets(standardsText)),
  ];
}

const childDocs = (project, child, standards) => codeDocs(child.name, childBlock(project, child), child, standards);

function principalDocs(project, standards) {
  const { config, multi, tracker } = project;
  const block = principalBlock(project);
  const own = project.code
    ? codeDocs(config.umbrella, block, project.code, standards)
    : [agentsDoc(config.umbrella, block, null), once('CLAUDE.md', '@AGENTS.md\n')];
  const values = { TRACKER: tracker, MULTI: multi ? 'sim' : '', LAYOUT: project.layout };
  const copy = (file, from) => once(file, render(model(from), values));
  return [
    ...own,
    copy('docs/agents/issue-tracker.md', 'docs/agents/issue-tracker.md'),
    copy('docs/agents/triage-labels.md', 'docs/agents/triage-labels.md'),
    copy('docs/agents/domain.md', 'docs/agents/domain.md'),
    copy('docs/delivery.md', `docs/delivery.${multi ? config.link : 'single'}.md`),
    ignoreDoc(['.worktrees/', ...(config.link === 'clone' ? project.children.map((c) => `/${c.path}/`) : [])]),
  ];
}

// The file on disk; null when nothing is there.
function readNow(dir, file) {
  const full = path.join(dir, file);
  let stat;
  try { stat = fs.lstatSync(full); } catch { return null; }
  if (stat.isSymbolicLink() && file === 'AGENTS.md') throw new git.Failure('AGENTS.md é um link simbólico; o setup escreve em arquivo de verdade');
  if (stat.isDirectory()) throw new git.Failure(`${file} é uma pasta, e deveria ser um arquivo`);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

// Each document with what is on disk and what it has to be.
const states = (dir, docs) => docs.map((doc) => {
  const now = readNow(dir, doc.file);
  return { doc, now, next: doc.next(now) };
});

function write(dir, docs) {
  const changes = states(dir, docs).filter((s) => s.next !== s.now);
  for (const { doc, next } of changes) {
    const full = path.join(dir, doc.file);
    let link = false;
    try { link = fs.lstatSync(full).isSymbolicLink(); } catch { /* not there yet */ }
    if (link) throw new git.Failure(`${doc.file} é um link simbólico; o setup escreve em arquivo de verdade`);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, next);
  }
  return changes.map((s) => s.doc.file);
}

// Whether a ref does not hold the file in the state the setup leaves it.
const lacking = (dir, doc, ref) => {
  const then = git.show(dir, ref, doc.file);
  return doc.next(then) !== then;
};

// Files that are ready on disk, are the setup's, and still have to be committed.
const uncommitted = (dir, docs) => states(dir, docs)
  .filter(({ doc, now, next }) => now !== null && next === now && doc.mine(now) && lacking(dir, doc, 'HEAD'))
  .map((s) => s.doc.file);

// Whether an apply here ends in a commit: something to be written that HEAD does not have, or left to commit.
const willCommit = (dir, docs) => states(dir, docs).some(({ doc, now, next }) => (next !== now
  ? next !== git.show(dir, 'HEAD', doc.file)
  : now !== null && doc.mine(now) && lacking(dir, doc, 'HEAD')));

// Files that are there, have to change and hold work that was not committed. The setup does not write over them,
// and leaves the whole repository alone.
const inTheWay = (dir, docs) => states(dir, docs)
  .filter(({ doc, now, next }) => now !== null && next !== now && git.dirty(dir, doc.file))
  .map((s) => s.doc.file);

const heldBy = (files) => `há mudança sem commit em ${files.join(', ')}, que o setup precisa alterar; faça o commit ou ponha a mudança de lado e rode de novo`;

const missingConfig = (root) => CONFIG.filter(([key, value]) => git.ask(root, 'config', '--local', '--get', key) !== value);

// Every generated document sends its reader to one section of the brief: says so when it is not there.
function briefWarning(root) {
  const brief = readNow(root, 'docs/brief.md');
  if (brief !== null && PLACE.test(brief.replace(/^\uFEFF/, ''))) return null;
  const missing = brief === null ? 'docs/brief.md não existe' : 'docs/brief.md não tem a seção «O que o lugar fixa»';
  return `${missing}, e os documentos de todos os repositórios apontam para essa seção; escreva-a no brief (uma linha dizendo que nada é fixo basta)`;
}

// Documents written for a shape the project no longer has. They are written once, so only a warning tells.
function staleLayouts(project) {
  return MARKED.flatMap((file) => {
    const found = (readNow(project.root, file) || '').match(LAYOUT_MARK);
    if (!found || found[1] === project.layout) return [];
    return [`${file} foi escrito para um projeto de ${LAYOUTS[found[1]]}, e o projeto agora é de ${LAYOUTS[project.layout]}; revise o arquivo, ou apague e rode o apply para receber o modelo atual`];
  });
}

const refHasAll = (dir, docs, ref) => docs.every((doc) => !lacking(dir, doc, ref));

// What the principal still has to commit about a linked submodule: its registration, or a pointer that stayed behind
// a commit the setup made in the child. A pointer is only ever moved forward.
function linkPending(root, child) {
  if (!git.submodules(root).has(child.path)) return [];
  const recorded = git.gitlink(root, 'HEAD', child.path);
  if (!recorded || !git.submodules(root, 'HEAD').has(child.path)) return ['.gitmodules', child.path];
  const dir = path.join(root, child.path);
  if (git.folder(dir) !== 'git') return [];
  const head = git.headCommit(dir);
  const follow = head && head !== recorded
    && git.ask(dir, 'log', '-1', '--format=%s', 'HEAD') === CHILD_MESSAGE
    && git.run(dir, ['merge-base', '--is-ancestor', recorded, head]).status === 0;
  return follow ? [child.path] : [];
}

// Commits these paths and nothing else that is staged or changed.
function commit(dir, files, message) {
  if (!files.length) return false;
  git.git(dir, 'add', '--', ...files);
  if (git.run(dir, ['diff', '--cached', '--quiet', '--ignore-submodules=none', '--', ...files]).status === 0) return false;
  git.git(dir, 'commit', '--quiet', '-m', message, '--', ...files);
  return true;
}

module.exports = {
  CHILD_MESSAGE, PRINCIPAL_MESSAGE, CONFIG, locate, agents, childDocs, principalDocs, readNow, states, write,
  uncommitted, willCommit, inTheWay, heldBy, missingConfig, briefWarning, staleLayouts, refHasAll, linkPending, commit,
};
