// Usage: node setup/flow.cjs
// Whole runs of setup.cjs on throwaway repositories (out/setup/): submodules born empty, clones born by request with
// content, a template that is slow to arrive and one repository with parts; then the guard scenarios of _guards.cjs.
'use strict';
const fs = require('fs'), path = require('path');
const { SKILL, FAKE, LABELS, GITHUB_LABELS, CHILD_MESSAGE, PRINCIPAL_MESSAGE, DOCS, has, matches, child, yaml, API, INFRA, WEB, THREE, NAMES, FOLDERS, ok, done, world, writeFile } = require('./_fixtures.cjs');
const { safety, dirty, defects, grows, addresses, hashes } = require('./_guards.cjs');
const { model, render } = require(path.join(SKILL, 'scripts', 'setup-lib', 'render.cjs'));

function submodules() {
  const w = world('submodule', { github: true });
  const OWNER = '# shop\n\nTexto do dono.\n\n## Discovery\n\nLeia o brief.\n';
  w.createPrincipal({ 'repos.yaml': THREE, 'AGENTS.md': OWNER });
  const inChild = (folder, ...args) => w.git(path.join(w.principal, folder), ...args);

  let r = w.run(['validate']);
  ok('submodule: validate', r.code === 0, r.out);
  const untouched = w.snapshot();
  w.setLabels(GITHUB_LABELS);
  r = w.run(['plan']);
  ok('submodule: plan exits 0 and changes nothing', r.code === 0 && w.snapshot() === untouched, r.out);
  ok('submodule: plan gives one gh repo create per child', matches(r.out, /gh repo create acme\/shop-/g) === 3 && has(r.out, "gh repo create acme/shop-api --public --description 'O api do pedido.'"), r.out);
  ok('submodule: plan gives the five label commands', matches(r.out, /gh label create \S+ --repo acme\/shop /g) === 5 && LABELS.every((l) => r.out.includes(`gh label create ${l} `)), r.out);
  ok('submodule: plan says which label is already there in other words, before the command that changes it', matches(r.out, /já existe, com outra/g) === 1
    && /^ {2}wontfix já existe, com outra descrição ou outra cor \(«This will not be worked on», ffffff\): .*\n {2}gh label create wontfix /m.test(r.out) && !r.out.includes('já existem'), r.out);
  w.setLabels(LABELS); // the agent creates them after the «sim»
  ok('submodule: plan gives the visibility of each repository to be born', matches(r.out, /^ {2}visibilidade: public$/gm) === 3, r.out);
  ok('submodule: plan says nothing is pushed', r.out.includes('o setup não faz push'), r.out);

  r = w.run(['apply']);
  ok('submodule: apply with no child born exits 3', r.code === 3 && NAMES.every((n) => r.last.includes(n)), r.out);
  ok('submodule: the principal has its documents, and no child folder', DOCS.every(w.exists) && w.read('CLAUDE.md') === '@AGENTS.md\n' && w.read('.gitignore') === '.worktrees/\n' && !FOLDERS.some(w.exists) && !w.exists('.gitmodules') && !w.exists('CODING_STANDARDS.md'), r.out);
  ok('submodule: the block comes after the owner text, with no gate', w.read('AGENTS.md').startsWith(`${OWNER}\n<!-- setup:start `) && has(w.read('AGENTS.md'), '## Repositórios', '## Agent skills', '`acme/shop`') && !w.read('AGENTS.md').includes('## Gate'), w.read('AGENTS.md'));
  ok('submodule: committed and clean', w.git(w.principal, 'log', '-1', '--format=%s') === PRINCIPAL_MESSAGE && w.git(w.principal, 'status', '--porcelain') === '', r.out);
  const setting = (key) => w.git(w.principal, 'config', '--local', '--get', key);
  ok('submodule: apply turned on the two git settings of this clone', setting('diff.submodule') === 'diff' && setting('push.recurseSubmodules') === 'check', r.out);
  r = w.run(['check']);
  ok('submodule: check with no child born exits 3', r.code === 3 && r.last === 'setup: 0 falhas, 0 avisos, 4 pendências', r.out);
  r = w.run(['check'], { brief: true });
  ok('submodule: without --all, check counts what is right in one line and still lists the rest',
    r.code === 3 && r.lines.filter((l) => /^ok /.test(l)).length === 1 && /^ok +\d+ itens certos/m.test(r.out) && r.lines.filter((l) => /^pendência /.test(l)).length === 4, r.out);

  NAMES.forEach(w.bare);
  r = w.run(['wait', '--minutes', '0.2', '--every', '1']);
  ok('submodule: wait sees the three', r.code === 0 && matches(r.out, /^apareceu: /gm) === 3, r.out);
  const shop = w.refs('shop');
  r = w.run(['apply']);
  ok('submodule: apply with the three born exits 0', r.code === 0, r.out);
  for (const [i, folder] of FOLDERS.entries()) {
    ok(`submodule: ${folder} born here on main, one commit, origin set, git dir absorbed`, inChild(folder, 'symbolic-ref', '--short', 'HEAD') === 'main'
      && inChild(folder, 'rev-list', '--count', 'HEAD') === '1' && inChild(folder, 'log', '-1', '--format=%s') === CHILD_MESSAGE
      && inChild(folder, 'config', '--get', 'remote.origin.url') === `${FAKE}acme/${NAMES[i]}.git`
      && fs.statSync(path.join(w.principal, folder, '.git')).isFile() && inChild(folder, 'status', '--porcelain') === '', r.out);
    ok(`submodule: ${folder} has its three documents`, ['AGENTS.md', 'CLAUDE.md', 'CODING_STANDARDS.md'].every((f) => w.exists(`${folder}/${f}`)), r.out);
  }
  ok('submodule: .gitmodules has relative addresses', NAMES.every((n) => w.read('.gitmodules').includes(`url = ../${n}.git\n`)), w.read('.gitmodules'));
  const changed = w.git(w.principal, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort().join(' ');
  ok('submodule: the second commit holds .gitmodules and the three pointers', changed === '.gitmodules api infra web', changed);
  const tree = w.git(w.principal, 'ls-tree', '-r', 'HEAD');
  ok('submodule: the principal records the pointers and the documents', matches(tree, /^160000 commit \w+\t(api|infra|web)$/gm) === 3 && ['AGENTS.md', 'CLAUDE.md', ...DOCS].every((f) => tree.includes(`\t${f}`)), tree);
  ok('submodule: nothing was pushed', NAMES.every((n) => w.refs(n).startsWith('|')) && w.refs('shop') === shop, NAMES.map(w.refs).join(' '));
  ok('submodule: the pushes are printed, children in delivery order, then the principal', has(r.out, 'git -C api push -u origin main', 'git push -u origin main') && r.out.indexOf('git -C api push') < r.out.indexOf('git -C infra push') && r.out.indexOf('git -C infra push') < r.out.indexOf('git -C web push') && r.out.indexOf('git -C web push') < r.out.indexOf('git push -u'), r.out);
  const api = w.read('api/AGENTS.md');
  ok('submodule: a child with no parts says its stack', api.includes('O api do pedido. Stack: `python`.'), api);
  ok('submodule: the child block', api.startsWith('# shop-api\n\n<!-- setup:start ') && has(api, 'não espera nenhum outro', 'A infraestrutura do projeto mora em `shop-infra`', '## Gate') && w.read('infra/AGENTS.md').includes('Este é o repositório de infraestrutura') && w.read('web/AGENTS.md').includes('entrega depois de `shop-infra`.'), api);
  ok('submodule: a principal with no code of its own says only where the code is', has(w.read('AGENTS.md'), 'os tickets. O código mora nos repositórios abaixo') && !w.read('AGENTS.md').includes('Guarda também') && !w.read('AGENTS.md').includes('A infraestrutura deste repositório'), w.read('AGENTS.md'));
  ok('submodule: the principal block has the table and the commands of a new clone', has(w.read('AGENTS.md'), '| `api/` | `shop-api` |', 'git submodule update --init\ngit -C api switch main\n', 'git config push.recurseSubmodules check'), w.read('AGENTS.md'));
  r = w.run(['check']);
  ok('submodule: check passes, with the three gates pending', r.code === 0 && matches(r.out, /gate: pendente/g) === 3 && r.last === 'setup: 0 falhas, 0 avisos, 7 pendências' && r.out.includes('shop-api: a publicar: 1 commit local'), r.out);

  const after = w.snapshot(FOLDERS);
  r = w.run(['apply']);
  ok('submodule: a second apply changes nothing', r.code === 0 && w.snapshot(FOLDERS) === after && matches(r.out, /- nada a fazer/g) === 4, r.out);
  r = w.run(['plan']);
  ok('submodule: plan has nothing left to do', matches(r.out, /apply: nada a fazer/g) === 3 && r.out.includes('Etiquetas de triagem em acme/shop: as cinco já existem.') && !r.out.includes('gh label create'), r.out);

  w.git(w.principal, 'config', '--unset', 'push.recurseSubmodules');
  r = w.run(['check']);
  ok('submodule: a missing git setting is a warning', r.code === 0 && /aviso +shop: falta git config push\.recurseSubmodules check/.test(r.out) && /^setup: 0 falhas, 1 aviso,/.test(r.last), r.out);
  r = w.run(['apply']);
  ok('submodule: and apply turns it on again', r.code === 0 && setting('push.recurseSubmodules') === 'check', r.out);

  const good = w.read('AGENTS.md');
  const wrong = good.replace('Este é o repositório principal', 'Este é outro repositório');
  writeFile(w.principal, 'AGENTS.md', wrong);
  r = w.run(['check']);
  ok('submodule: check fails on an edited block', r.code === 1 && /falha .*shop: bloco do AGENTS.md diferente/.test(r.out), r.out);
  const head = w.git(w.principal, 'rev-parse', 'HEAD');
  r = w.run(['apply']);
  ok('submodule: an edit that is not committed is not written over', r.code === 1 && w.read('AGENTS.md') === wrong && w.git(w.principal, 'rev-parse', 'HEAD') === head && r.out.includes('há mudança sem commit em AGENTS.md'), r.out);
  w.git(w.principal, 'commit', '--quiet', '-am', 'docs: edit inside the block');
  r = w.run(['apply']);
  ok('submodule: a block edited and committed is restored in a commit', r.code === 0 && w.read('AGENTS.md') === good && w.git(w.principal, 'log', '-1', '--format=%s') === PRINCIPAL_MESSAGE && w.run(['check']).code === 0, r.out);

  writeFile(w.principal, 'AGENTS.md', `${good.replace('Texto do dono.', 'Texto novo do dono.')}\nNota do dono.\n`);
  const edited = w.read('AGENTS.md');
  const kept = w.git(w.principal, 'rev-parse', 'HEAD');
  r = w.run(['apply']);
  ok('submodule: text outside the block is kept and not committed by the setup', r.code === 0 && w.read('AGENTS.md') === edited && w.git(w.principal, 'rev-parse', 'HEAD') === kept && w.run(['check']).code === 0, r.out);
  w.git(w.principal, 'commit', '--quiet', '-am', 'docs: notes of the owner');

  writeFile(w.principal, 'repos.yaml', THREE + child('shop-jobs', 'jobs', 'app', 'python'));
  r = w.run(['plan']);
  ok('submodule: plan shows only the new repository as missing', r.code === 0 && matches(r.out, /gh repo create/g) === 1 && r.out.includes('gh repo create acme/shop-jobs ') && matches(r.out, /no host: existe/g) === 3, r.out);
  w.bare('shop-jobs');
  r = w.run(['apply']);
  ok('submodule: the fourth is added, and the table has four rows', r.code === 0 && matches(w.read('AGENTS.md'), /^\| `\w+\/` \| `shop-/gm) === 4 && w.read('AGENTS.md').endsWith('Nota do dono.\n') && w.git(w.principal, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort().join(' ') === '.gitmodules AGENTS.md jobs', r.out);
  ok('submodule: repos.yaml stays for the owner to commit', w.git(w.principal, 'status', '--porcelain') === ' M repos.yaml' && r.out.includes('repos.yaml tem mudança sem commit'), r.out);
  ok('submodule: check still passes', w.run(['check']).code === 0);

  // what the setup writes later in a child that already has history goes to its branch, and the pointer follows
  w.git(w.principal, 'commit', '--quiet', '-am', 'chore: add jobs');
  [...FOLDERS, 'jobs'].forEach((folder) => inChild(folder, 'push', '--quiet', 'origin', 'main'));
  writeFile(w.principal, 'repos.yaml', w.read('repos.yaml').replace('O api do pedido.', 'A nova frase da API.'));
  r = w.run(['apply']);
  ok('submodule: a child with history is written on the setup branch, and its pointer follows', r.code === 0 && inChild('api', 'symbolic-ref', '--short', 'HEAD') === 'agent-setup'
    && inChild('web', 'symbolic-ref', '--short', 'HEAD') === 'main' && w.git(w.principal, 'ls-tree', 'HEAD', 'api').includes(inChild('api', 'rev-parse', 'HEAD')) && w.run(['check']).code === 0, r.out);
  inChild('api', 'switch', '--quiet', 'main');
  const onMain = w.snapshot([...FOLDERS, 'jobs']);
  r = w.run(['apply']);
  ok('submodule: back on main before the merge, apply leaves the child alone', r.code === 0 && w.snapshot([...FOLDERS, 'jobs']) === onMain && r.out.includes('já estão no branch agent-setup'), r.out);
  w.safe();
}

async function clones() {
  const w = world('clone');
  const TEMPLATE = '# Template\n\nTexto do template.\n';
  const CI = 'name: ci\non: [push]\njobs: {}\n';
  const birth = (name) => w.born(name, { 'AGENTS.md': TEMPLATE, '.github/workflows/ci.yml': CI });
  const template = (name) => `    template: ${name}\n`;
  const blockOf = (text) => text.slice(text.indexOf('<!-- setup:start'), text.indexOf('<!-- setup:end'));
  w.createPrincipal({ 'repos.yaml': yaml('clone', 'request', API + template('lambda-python') + WEB.replace('shop-infra', 'shop-api') + template('spa') + INFRA, '  at: acme/platform\n') });
  const inChild = (folder, ...args) => w.git(path.join(w.principal, folder), ...args);

  let r = w.run(['plan']);
  ok('clone: off GitHub, plan names the five labels in one line', r.lines.some((l) => l.startsWith('Etiquetas de triagem: crie ') && LABELS.every((label) => l.includes(label)) && l.includes('ainda estão por criar')), r.out);
  ok('clone: plan gives the visibility of each repository to be born, on any host', matches(r.out, /^ {2}visibilidade: public$/gm) === 3, r.out);
  ok('clone: plan asks for the requests and gives no gh repo create', r.code === 0 && has(r.out, 'abra o pedido de shop-api (template lambda-python) em acme/platform') && matches(r.out, /procure um pedido aberto/g) === 3 && !r.out.includes('gh repo create') && !r.out.includes('gh '), r.out);
  w.git(w.principal, 'remote', 'set-url', 'origin', `${FAKE}acme/shop.git`);
  r = w.run(['plan']);
  ok('clone: on GitHub, plan also looks for an open request', r.out.includes("gh issue list --repo acme/platform --search 'shop-api in:title' --state open"), r.out);
  w.git(w.principal, 'remote', 'set-url', 'origin', w.origin);

  const late = setTimeout(() => { birth('shop-api'); birth('shop-web'); }, 3000);
  r = await w.start(['wait', '--minutes', '0.12', '--every', '1']);
  clearTimeout(late);
  ok('clone: wait sees two appear and gives up on the third', r.code === 3 && has(r.out, 'apareceu: shop-api', 'apareceu: shop-web') && r.last.includes('shop-infra') && !r.last.includes('shop-api'), r.out);

  r = w.run(['apply', '--branch', 'feature/agent-setup']);
  ok('clone: apply with two of three exits 3', r.code === 3 && w.exists('api/AGENTS.md') && w.exists('web/AGENTS.md') && !w.exists('infra'), r.out);
  const later = setTimeout(() => birth('shop-infra'), 3000);
  r = await w.start(['wait', '--minutes', '0.3', '--every', '1']);
  clearTimeout(later);
  ok('clone: wait sees the third appear', r.code === 0 && r.out.includes('apareceu: shop-infra'), r.out);

  const before = ['shop', ...NAMES].map(w.refs).join('\n');
  r = w.run(['apply', '--branch', 'feature/agent-setup']);
  ok('clone: apply finishes later', r.code === 0, r.out);
  for (const folder of FOLDERS) {
    const agents = w.read(`${folder}/AGENTS.md`);
    ok(`clone: ${folder} is a clone on the setup branch, one commit ahead`, inChild(folder, 'symbolic-ref', '--short', 'HEAD') === 'feature/agent-setup'
      && inChild(folder, 'rev-list', '--count', 'origin/main..HEAD') === '1' && inChild(folder, 'status', '--porcelain') === '' && fs.statSync(path.join(w.principal, folder, '.git')).isDirectory(), r.out);
    ok(`clone: ${folder} keeps the template text, with the block and the gate after it`, agents.startsWith(`${TEMPLATE}\n<!-- setup:start `) && has(agents, '<!-- setup:end -->\n\n## Gate') && blockOf(agents).includes('«O que o lugar fixa»'), agents);
    ok(`clone: ${folder} keeps the workflow byte for byte`, w.read(`${folder}/.github/workflows/ci.yml`) === CI);
  }
  ok('clone: the principal ignores the folders and records no submodule', !w.exists('.gitmodules') && w.read('.gitignore') === '.worktrees/\n/api/\n/web/\n/infra/\n' && !w.git(w.principal, 'ls-files', '--stage').includes('160000') && w.git(w.principal, 'status', '--porcelain') === '', w.git(w.principal, 'status', '--porcelain'));
  ok('clone: the principal block has the clone commands and points to what the place fixes', has(blockOf(w.read('AGENTS.md')), `git clone ${w.barePath('shop-api')} api`, '«O que o lugar fixa» do `docs/brief.md`', 'clonados em pastas que o git deste repositório ignora'), w.read('AGENTS.md'));
  ok('clone: the child block names the template', w.read('api/AGENTS.md').includes('Nasceu do template `lambda-python`.'));
  ok('clone: nothing was pushed', ['shop', ...NAMES].map(w.refs).join('\n') === before);
  ok('clone: the delivery protocol is the one of clones', w.read('docs/delivery.md') === render(model('docs/delivery.clone.md'), { TRACKER: 'acme/shop', MULTI: 'sim' }));
  r = w.run(['check']);
  ok('clone: check passes, labels unchecked off GitHub', r.code === 0 && has(r.out, 'etiquetas: não conferido', 'clone ignorado pelo principal'), r.out);
  const after = w.snapshot(FOLDERS);
  r = w.run(['apply', '--branch', 'feature/agent-setup']);
  ok('clone: a second apply changes nothing', r.code === 0 && w.snapshot(FOLDERS) === after, r.out);

  // another machine, after the owner published: the setup branch is on the host, not yet merged
  FOLDERS.forEach((folder) => inChild(folder, 'push', '--quiet', 'origin', 'feature/agent-setup'));
  w.git(w.principal, 'push', '--quiet', 'origin', 'main');
  const fresh = path.join(w.dir, 'fresh');
  w.git(w.dir, 'clone', '--quiet', w.origin, fresh);
  r = w.run(['apply', '--branch', 'feature/agent-setup'], { root: fresh });
  ok('clone: a new machine clones the children and does not write a second setup branch', r.code === 0 && matches(r.out, /já estão no branch feature\/agent-setup/g) === 3
    && w.git(path.join(fresh, 'api'), 'for-each-ref', '--format=%(refname:short)', 'refs/heads') === 'main' && w.git(fresh, 'status', '--porcelain') === '', r.out);
  w.safe();
}

async function templates() {
  const w = world('template');
  w.createPrincipal({ 'repos.yaml': yaml('clone', 'request', `${API}    template: lambda-python\n`, '  at: acme/platform\n') });
  w.bare('shop-api'); // the request was served: the repository is there, and what the template puts in it is on its way

  let r = w.run(['plan']);
  ok('template: plan says the content has not arrived', r.code === 0 && has(r.out, '  visibilidade: public\n', 'o conteúdo do template lambda-python ainda não chegou', 'apply: pula este repositório até o conteúdo do template chegar', '1 repositório ainda por nascer') && !r.out.includes('como nasce'), r.out);
  r = w.run(['apply']);
  ok('template: apply leaves it for later, saying why', r.code === 3 && !w.exists('api') && r.out.includes('pendente: existe no host, mas o conteúdo do template lambda-python ainda não chegou'), r.out);
  r = w.run(['check']);
  ok('template: check counts it as not born', r.code === 3 && /pendência +shop-api: existe no host, mas o conteúdo do template/.test(r.out), r.out);
  r = w.run(['wait', '--minutes', '0.03', '--every', '1']);
  ok('template: wait gives up while it is empty', r.code === 3 && r.last.includes('shop-api (sem o conteúdo do template)'), r.out);

  let filled = false;
  const late = setTimeout(() => { w.fill('shop-api', { 'AGENTS.md': '# From the template\n' }); filled = true; }, 3000);
  r = await w.start(['wait', '--minutes', '0.3', '--every', '1']);
  clearTimeout(late);
  ok('template: wait succeeds only after the commits arrive', r.code === 0 && filled && has(r.out, 'ainda não chegou', 'apareceu: shop-api'), r.out);
  r = w.run(['apply']);
  ok('template: apply then works over the content of the template, on the setup branch', r.code === 0 && w.read('api/AGENTS.md').startsWith('# From the template\n\n<!-- setup:start ')
    && w.git(path.join(w.principal, 'api'), 'rev-list', '--count', 'origin/main..agent-setup') === '1', r.out);
  w.safe();
}

function single() {
  const w = world('single', { github: true });
  const parts = ['apps/web nextjs app', 'apps/api python app', 'infra terraform infra'].map((p) => p.split(' '));
  const text = `version: 2\nowner: acme\numbrella: shop\nrepos:\n  - name: shop\n    path: .\n    visibility: private\n    purpose: A loja inteira.\n    parts:\n${parts.map(([folder, stack, kind]) => `      - path: ${folder}\n        kind: ${kind}\n        stack: ${stack}\n`).join('')}`;
  w.createPrincipal({ 'repos.yaml': text, 'apps/web/page.tsx': 'export default 1;\n', 'docs/brief.md': null });
  w.git(w.principal, 'switch', '--quiet', '-c', 'work');

  w.setLabels([]);
  let r = w.run(['plan']);
  w.setLabels(LABELS);
  ok('single: plan has no repository to create', r.code === 0 && !r.out.includes('gh repo create') && r.out.includes('gh label create') && !r.out.includes('visibilidade:'), r.out);
  ok('single: with no brief, plan warns that the documents point to it', r.out.includes('aviso: docs/brief.md não existe'), r.out);
  ok('single: wait has nothing to wait for', w.run(['wait']).code === 0);
  r = w.run(['apply', '--standards', 'Python=panlabs-python-standards']);
  ok('single: apply exits 0', r.code === 0, r.out);
  const agents = w.read('AGENTS.md');
  ok('single: the block has the parts and where the infrastructure lives', agents.startsWith('# shop\n\n<!-- setup:start ') && has(agents, '## Repositório\n', '| `apps/web/` | aplicação | nextjs |', '| `apps/api/` | aplicação | python |', '| `infra/` | infraestrutura | terraform |', 'A infraestrutura mora só em `infra/`', '«O que o lugar fixa» do `docs/brief.md`', '## Agent skills', '<!-- setup:end -->\n\n## Gate\n\nAinda não há gate'), agents);
  const standards = w.read('CODING_STANDARDS.md');
  ok('single: the standards list the three stacks', has(standards, '- **`nextjs`** (`apps/web/`): ainda sem padrão escrito.', '- **`python`** (`apps/api/`): siga a skill `panlabs-python-standards`, instalada neste ambiente. Carregue-a antes de criar, revisar ou mudar a forma de código.', '- **`terraform`** (`infra/`): ainda sem padrão escrito.'), standards);
  ok('single: the documents', DOCS.every(w.exists) && w.read('docs/delivery.md') === render(model('docs/delivery.single.md'), {}) && !w.read('docs/agents/issue-tracker.md').includes('pasta de código') && !w.exists('.gitmodules'), r.out);
  ok('single: committed on the current branch', w.git(w.principal, 'symbolic-ref', '--short', 'HEAD') === 'work' && w.git(w.principal, 'log', '-1', '--format=%s') === PRINCIPAL_MESSAGE && w.git(w.principal, 'rev-list', '--count', 'main..work') === '1' && w.git(w.principal, 'status', '--porcelain') === '' && r.out.includes('git push -u origin work'), r.out);
  r = w.run(['check']);
  ok('single: check passes with one gate pending', r.code === 0 && matches(r.out, /gate: pendente/g) === 1 && r.out.includes('as cinco estão em acme/shop'), r.out);
  ok('single: and warns, without failing, that there is no brief', /aviso +docs\/brief\.md não existe/.test(r.out) && /^setup: 0 falhas, 1 aviso,/.test(r.last), r.out);
  writeFile(w.principal, 'docs/brief.md', '# Brief\n\nNada sobre o lugar.\n\n## O que o lugar fixa, e mais\n');
  r = w.run(['check']);
  ok('single: a brief without the section is warned about too', r.code === 0 && /aviso +docs\/brief\.md não tem a seção «O que o lugar fixa»/.test(r.out) && w.run(['plan']).out.includes('aviso: docs/brief.md não tem a seção'), r.out);
  writeFile(w.principal, 'docs/brief.md', '# Brief\r\n\r\n### O que o lugar fixa\r\n\r\nNada.\r\n');
  r = w.run(['check']);
  ok('single: with the section, at any level, there is no warning', r.code === 0 && !r.out.includes('brief.md') && !w.run(['plan']).out.includes('brief.md'), r.out);
  w.git(w.principal, 'add', 'docs/brief.md');
  w.git(w.principal, 'commit', '--quiet', '-m', 'docs: brief');
  const after = w.snapshot();
  r = w.run(['apply']);
  ok('single: a second apply, even without --standards, changes nothing', r.code === 0 && w.snapshot() === after && r.out.includes('nada a fazer'), r.out);
  writeFile(w.principal, 'AGENTS.md', agents.replace(/Ainda não há gate[^\n]*/, '`make check`'));
  w.git(w.principal, 'commit', '--quiet', '-am', 'build: gate');
  r = w.run(['apply']);
  ok('single: a written gate is never touched again', r.code === 0 && w.read('AGENTS.md').includes('## Gate\n\n`make check`\n') && !w.run(['check']).out.includes('gate: pendente'), r.out);
  w.safe();
}

(async () => {
  submodules();
  await clones();
  await templates();
  single();
  safety();
  dirty();
  defects();
  grows();
  addresses();
  hashes();
  done();
})().catch((e) => { console.log(`FAIL the test itself: ${e.stack}`); process.exit(1); });
