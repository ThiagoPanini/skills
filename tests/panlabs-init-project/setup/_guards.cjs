// The guard scenarios of flow.cjs: what must be left alone, what `check` catches and the less common shapes.
'use strict';
const fs = require('fs'), path = require('path');
const { DOCS, has, matches, child, yaml, API, WEB, THREE, NAMES, FOLDERS, LABELS, ok, world, writeFile } = require('./_fixtures.cjs');

function safety() {
  const w = world('safety');
  const OWNER = '# shop\n\n## Agent skills\n\nAs minhas.\n';
  w.createPrincipal({ 'repos.yaml': THREE, 'AGENTS.md': OWNER, 'notes.txt': 'a\n' });
  NAMES.forEach(w.bare);
  writeFile(w.principal, 'api/keep.txt', 'keep\n');
  w.git(w.principal, 'init', '--quiet', 'web');
  const web = path.join(w.principal, 'web');
  w.git(web, 'remote', 'add', 'origin', 'https://example.invalid/other/web.git');
  w.git(web, 'commit', '--quiet', '--allow-empty', '-m', 'mine');
  const webHead = w.git(web, 'rev-parse', 'HEAD');
  writeFile(w.principal, 'staged.txt', 'staged\n');
  w.git(w.principal, 'add', 'staged.txt');
  writeFile(w.principal, 'notes.txt', 'b\n');

  let r = w.run(['plan']);
  ok('safety: plan warns that apply will refuse both', r.code === 0 && matches(r.out, /apply: recusa: /g) === 2, r.out);
  r = w.run(['apply']);
  ok('safety: apply exits 1, naming the two', r.code === 1 && has(r.last, 'shop-api', 'shop-web') && !r.last.includes('shop-infra'), r.out);
  ok('safety: a plain folder is left as it was', fs.readdirSync(path.join(w.principal, 'api')).join() === 'keep.txt' && w.read('api/keep.txt') === 'keep\n');
  ok('safety: a repository with another origin is left as it was', w.git(web, 'rev-parse', 'HEAD') === webHead && fs.readdirSync(web).join() === '.git' && w.git(web, 'config', '--get', 'remote.origin.url') === 'https://example.invalid/other/web.git');
  ok('safety: the one that was fine is linked', w.read('.gitmodules').includes('path = infra') && !w.read('.gitmodules').includes('path = web'));
  const committed = w.git(w.principal, 'show', '--name-only', '--format=', 'HEAD');
  ok('safety: what the owner staged or changed stays out of the commit', !committed.includes('staged.txt') && !committed.includes('notes.txt') && committed.includes('infra') && /^A {2}staged\.txt$/m.test(w.git(w.principal, 'status', '--porcelain')) && /^ M notes\.txt$/m.test(w.git(w.principal, 'status', '--porcelain')), committed);
  ok('safety: the owner already had «Agent skills», so the block has none', matches(w.read('AGENTS.md'), /^## Agent skills$/gm) === 1 && w.read('AGENTS.md').startsWith(OWNER), w.read('AGENTS.md'));
  r = w.run(['check']);
  ok('safety: check fails on the two', r.code === 1 && /falha .*shop-api: api\/ existe/.test(r.out) && /falha .*shop-web: origin é/.test(r.out) && !/falha .*: bloco.*ausente.*infra/.test(r.out), r.out);

  const good = w.read('repos.yaml');
  const head = w.git(w.principal, 'rev-parse', 'HEAD');
  writeFile(w.principal, 'repos.yaml', good.replace('link: submodule', 'link: symlink'));
  for (const command of ['validate', 'plan', 'wait', 'apply', 'check']) {
    r = w.run([command]);
    ok(`safety: ${command} refuses an invalid repos.yaml with exit 2`, r.code === 2 && /^(erro:|falha) +link: /m.test(r.out) && w.git(w.principal, 'rev-parse', 'HEAD') === head, r.out);
  }
  fs.rmSync(path.join(w.principal, 'repos.yaml'));
  ok('safety: no repos.yaml is invalid input', w.run(['apply']).code === 2);
  writeFile(w.principal, 'repos.yaml', good);
  ok('safety: a folder inside the repository is not a root', w.run(['apply'], { root: path.join(w.principal, 'docs') }).code === 2);
  fs.mkdirSync(path.join(w.dir, 'plain'));
  writeFile(w.dir, 'plain/repos.yaml', good);
  ok('safety: a folder that is no repository is not a root', w.run(['apply'], { root: path.join(w.dir, 'plain') }).code === 2);
  ok('safety: bad arguments are invalid input', [['fly'], ['plan', '--force'], ['wait', '--minutes', 'soon'], ['apply', '--standards', 'python'], ['apply', '--branch', 'a..b']].every((args) => w.run(args).code === 2));
  w.git(w.principal, 'remote', 'remove', 'origin');
  r = w.run(['plan']);
  ok('safety: with no origin and no url, the address is unknown', r.code === 2 && r.out.includes('não tem `origin`'), r.out);
  w.safe();
}

// Work the owner has not committed is never written over: the repository that holds it is left alone.
function dirty() {
  const w = world('dirty');
  w.createPrincipal({ 'repos.yaml': yaml('submodule', 'hand', API + WEB.replace('shop-infra', 'shop-api')), 'AGENTS.md': '# shop\n\nDo dono.\n' });
  w.born('shop-api', { 'README.md': 'api\n' });
  w.born('shop-web', { 'AGENTS.md': '# web\n' });
  const web = path.join(w.principal, 'web');
  w.git(w.principal, 'clone', '--quiet', w.barePath('shop-web'), 'web');
  writeFile(web, 'AGENTS.md', '# web\n\nStill writing.\n');
  writeFile(w.principal, 'AGENTS.md', '# shop\n\nDo dono, ainda escrevendo.\n');
  const mine = w.read('AGENTS.md'), theirs = w.read('web/AGENTS.md');
  const head = w.git(w.principal, 'rev-parse', 'HEAD'), webHead = w.git(web, 'rev-parse', 'HEAD');

  let r = w.run(['plan']);
  ok('dirty: plan warns that apply will refuse both', r.code === 0 && matches(r.out, /há mudança sem commit em AGENTS\.md/g) === 2, r.out);
  r = w.run(['apply']);
  ok('dirty: apply fails for the principal and for the child, naming the file', r.code === 1 && has(r.last, 'shop-web', 'principal') && !r.last.includes('shop-api') && matches(r.out, /há mudança sem commit em AGENTS\.md/g) === 2, r.out);
  ok('dirty: both files are byte for byte what they were', w.read('AGENTS.md') === mine && w.read('web/AGENTS.md') === theirs);
  ok('dirty: nothing else was touched in those two', w.git(w.principal, 'rev-parse', 'HEAD') === head && !['CLAUDE.md', 'docs/delivery.md', '.gitignore', '.gitmodules', 'web/CLAUDE.md'].some(w.exists)
    && w.git(web, 'rev-parse', 'HEAD') === webHead && w.git(web, 'symbolic-ref', '--short', 'HEAD') === 'main' && !fs.readFileSync(path.join(w.principal, '.git/config'), 'utf8').includes('recurseSubmodules'), r.out);
  ok('dirty: the other repository goes on, and waits to be linked', w.exists('api/AGENTS.md') && r.out.includes('ainda não ligado'), r.out);

  w.git(w.principal, 'add', 'AGENTS.md');
  ok('dirty: staged is still not committed', w.run(['apply']).code === 1 && w.read('AGENTS.md') === mine);
  w.git(w.principal, 'commit', '--quiet', '-m', 'docs: mine');
  r = w.run(['apply']);
  ok('dirty: once committed, the principal is applied and links what is ready', r.code === 1 && r.last.includes('shop-web') && !r.last.includes('principal') && w.exists('docs/delivery.md')
    && w.read('.gitmodules').includes('path = api') && !w.read('.gitmodules').includes('path = web') && w.read('web/AGENTS.md') === theirs, r.out);
  w.git(web, 'commit', '--quiet', '-am', 'docs: mine');
  r = w.run(['apply']);
  ok('dirty: once committed in the child, apply works there too', r.code === 0 && w.git(web, 'symbolic-ref', '--short', 'HEAD') === 'agent-setup' && w.read('web/AGENTS.md').startsWith(theirs)
    && w.read('.gitmodules').includes('path = web') && w.run(['check']).code === 0, r.out);
  w.safe();
}

function defects() {
  const w = world('defects', { github: true });
  w.createPrincipal({ 'repos.yaml': THREE });
  NAMES.forEach(w.bare);
  const inChild = (folder, ...args) => w.git(path.join(w.principal, folder), ...args);
  let r = w.run(['apply']);
  const changed = w.git(w.principal, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort().join(' ');
  ok('defects: with all born, one commit holds everything', r.code === 0 && w.git(w.principal, 'rev-list', '--count', 'HEAD') === '2' && changed === ['.gitignore', '.gitmodules', 'AGENTS.md', 'CLAUDE.md', ...DOCS, 'api', 'infra', 'web'].sort().join(' '), changed);
  ok('defects: the baseline passes', w.run(['check']).code === 0);

  // one defect at a time, each undone before the next
  const caught = (what, plant, undo, expected) => {
    plant();
    const got = w.run(['check']);
    ok(`defects: check catches ${what}`, got.code === 1 && expected.test(got.out), got.out);
    undo();
  };
  const restore = (folder, file) => () => w.git(path.join(w.principal, folder), 'checkout', '--quiet', '--', file);
  const remove = (file) => () => fs.rmSync(path.join(w.principal, file));
  caught('CLAUDE.md removed', remove('CLAUDE.md'), restore('.', 'CLAUDE.md'), /falha +shop: falta CLAUDE\.md/);
  caught('CLAUDE.md removed in a child', remove('api/CLAUDE.md'), restore('api', 'CLAUDE.md'), /falha +shop-api: falta CLAUDE\.md/);
  caught('a docs/agents file removed', remove('docs/agents/domain.md'), restore('.', 'docs/agents/domain.md'), /falha +shop: falta docs\/agents\/domain\.md/);
  const unregister = () => w.git(w.principal, 'config', '--file', '.gitmodules', '--remove-section', 'submodule.api');
  caught('a child unregistered from .gitmodules', unregister, restore('.', '.gitmodules'), /falha +shop-api: não está em \.gitmodules/);
  unregister();
  r = w.run(['apply']);
  ok('defects: apply does not write over an uncommitted change to .gitmodules', r.code === 1 && r.out.includes('há mudança sem commit em .gitmodules') && !w.read('.gitmodules').includes('path = api'), r.out);
  w.git(w.principal, 'commit', '--quiet', '-am', 'chore: unlink api');
  r = w.run(['apply']);
  ok('defects: once it is committed, apply registers it again', r.code === 0 && w.read('.gitmodules').includes('path = api') && w.run(['check']).code === 0 && w.git(w.principal, 'status', '--porcelain') === '', r.out);

  w.setLabels(LABELS.filter((l) => l !== 'wontfix'));
  r = w.run(['check']);
  ok('defects: a missing label is a warning, not a failure', r.code === 0 && /aviso +etiquetas: faltam em acme\/shop: wontfix/.test(r.out) && r.last === 'setup: 0 falhas, 1 aviso, 7 pendências', r.out);
  r = w.run(['plan']);
  ok('defects: plan gives a command only for the label that is missing', matches(r.out, /gh label create /g) === 1 && r.out.includes('gh label create wontfix ') && r.out.includes('  já existem: needs-triage, needs-info, ready-for-agent, ready-for-human') && !r.out.includes('já existe, com outra'), r.out);
  w.setLabels(null);
  r = w.run(['plan']);
  ok('defects: when gh fails, plan gives the five commands and says it could not see what is there', r.code === 0 && matches(r.out, /gh label create /g) === 5 && r.out.includes('Etiquetas de triagem em acme/shop, sem saber quais já existem (o gh falhou: '), r.out);
  r = w.run(['check']);
  ok('defects: and check leaves the labels unchecked, as a pendency', r.code === 0 && /pendência +etiquetas: não conferido \(o gh falhou: /.test(r.out) && /^setup: 0 falhas, 0 avisos, 8 pendências/.test(r.last), r.out);
  w.setLabels(LABELS);
  writeFile(w.principal, 'CLAUDE.md', 'outra coisa\n');
  r = w.run(['check']);
  ok('defects: a CLAUDE.md that does not cite AGENTS.md is a warning', r.code === 0 && r.out.includes('CLAUDE.md não cita'), r.out);
  restore('.', 'CLAUDE.md')();

  // a commit the owner's hook refuses is picked up by the next apply
  writeFile(w.principal, '.git/hooks/pre-commit', '#!/bin/sh\nexit 1\n');
  fs.chmodSync(path.join(w.principal, '.git/hooks/pre-commit'), 0o755);
  writeFile(w.principal, 'repos.yaml', THREE.replace('O web do pedido.', 'A vitrine.'));
  r = w.run(['apply']);
  ok('defects: a refused commit is a failure', r.code === 1 && r.last.includes('principal'), r.out);
  r = w.run(['check']);
  ok('defects: check sees what was left uncommitted', r.code === 1 && /mudança do setup sem commit \(.*AGENTS\.md/.test(r.out), r.out);
  remove('.git/hooks/pre-commit')();
  r = w.run(['apply']);
  ok('defects: the next apply commits it, with the pointer of the child', r.code === 0 && w.git(w.principal, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort().join(' ') === 'AGENTS.md web' && w.run(['check']).code === 0, r.out);

  // a new clone of the principal, where the submodule folders are empty
  FOLDERS.forEach((folder) => inChild(folder, 'push', '--quiet', 'origin', 'HEAD:main'));
  w.git(w.principal, 'commit', '--quiet', '-am', 'chore: repos');
  w.git(w.principal, 'push', '--quiet', 'origin', 'main');
  const fresh = path.join(w.dir, 'fresh');
  w.git(w.dir, 'clone', '--quiet', w.origin, fresh);
  r = w.run(['check'], { root: fresh });
  ok('defects: check says how to fill an empty submodule folder', r.code === 1 && r.out.includes('git submodule update --init api'), r.out);
  const allowFiles = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'protocol.file.allow', GIT_CONFIG_VALUE_0: 'always' };
  const head = w.git(fresh, 'rev-parse', 'HEAD');
  r = w.run(['apply'], { root: fresh, extra: allowFiles });
  ok('defects: apply in a new clone brings the submodules, turns on its settings and commits nothing', r.code === 0 && w.git(fresh, 'config', '--local', '--get', 'push.recurseSubmodules') === 'check' && fs.existsSync(path.join(fresh, 'api', 'AGENTS.md')) && w.git(fresh, 'rev-parse', 'HEAD') === head && w.git(fresh, 'status', '--porcelain') === '' && w.run(['check'], { root: fresh }).code === 0, r.out);
  w.safe();
}

// A project of one repository that gains another: the documents written once still speak of one.
function grows() {
  const w = world('grows');
  const own = '  - name: shop\n    path: .\n    visibility: private\n    purpose: A loja inteira.\n    parts:\n      - path: apps/web\n        kind: app\n        stack: nextjs\n      - path: infra\n        kind: infra\n        stack: terraform\n';
  w.createPrincipal({ 'repos.yaml': `version: 2\nowner: acme\numbrella: shop\nrepos:\n${own}` });
  let r = w.run(['apply']);
  const starts = (file, layout) => w.read(file).startsWith(`<!-- setup: ${layout} -->\n`);
  ok('grows: one repository, documents marked single', r.code === 0 && starts('docs/delivery.md', 'single') && starts('docs/agents/issue-tracker.md', 'single') && !r.out.includes('git config'), r.out);
  r = w.run(['check']);
  ok('grows: with no warning, and no git setting to ask for', r.code === 0 && !r.out.includes('foi escrito para') && !r.out.includes('git config'), r.out);

  writeFile(w.principal, 'repos.yaml', `version: 2\nowner: acme\numbrella: shop\nlink: submodule\ncreate:\n  via: hand\nrepos:\n${own}${child('shop-lib', 'lib', 'app', 'python')}`);
  w.bare('shop-lib');
  r = w.run(['apply']);
  ok('grows: apply warns that two documents were written for one repository', r.code === 0 && starts('docs/delivery.md', 'single')
    && matches(r.out, /^aviso: docs\/(delivery|agents\/issue-tracker)\.md foi escrito para um projeto de um repositório só, e o projeto agora é de submódulos/gm) === 2, r.out);
  ok('grows: the principal block speaks of its own code, of the rest and of its infrastructure', has(w.read('AGENTS.md'), 'os tickets. Guarda também o código da linha `.` da tabela. O resto do código mora nos repositórios abaixo', 'A infraestrutura deste repositório mora só em `infra/`'), w.read('AGENTS.md'));
  r = w.run(['check']);
  ok('grows: check gives the two warnings and no failure', r.code === 0 && matches(r.out, /^aviso +docs\/\S+ foi escrito para/gm) === 2 && /^setup: 0 falhas, 2 avisos,/.test(r.last), r.out);
  writeFile(w.principal, 'docs/delivery.md', w.read('docs/delivery.md').replace('<!-- setup: single -->\n', ''));
  w.git(w.principal, 'commit', '--quiet', '-m', 'docs: ours now', '--', 'docs/delivery.md');
  ok('grows: a file with no mark is left in peace', matches(w.run(['check']).out, /foi escrito para/g) === 1);
  for (const file of ['docs/delivery.md', 'docs/agents/issue-tracker.md']) fs.rmSync(path.join(w.principal, file));
  r = w.run(['apply']);
  ok('grows: deleted and applied again, the current models come, committed', r.code === 0 && starts('docs/delivery.md', 'submodule') && starts('docs/agents/issue-tracker.md', 'submodule') && !r.out.includes('foi escrito para')
    && w.git(w.principal, 'status', '--porcelain', '--', 'docs') === '' && w.run(['check']).code === 0, r.out);
  w.safe();
}

// The principal holds code too; one child lives under another account and one already had an address of its own.
function addresses() {
  const w = world('addresses');
  const entry = (name, folder, stack, visibility, extra = '') => `  - name: ${name}\n    path: ${folder}\n    kind: app\n    stack: ${stack}\n    visibility: ${visibility}\n    purpose: O ${name} da loja.\n${extra}`;
  const old = w.barePath('legacy/old-name');
  const text = `version: 2\nowner: other\numbrella: shop\nlink: submodule\ncreate:\n  via: hand\nrepos:\n${entry('shop', '.', 'python', 'public')}  - name: shop-lib\n    path: lib\n    visibility: public\n    purpose: O shop-lib da loja.\n    after: [shop]\n    parts:\n      - path: src\n        kind: app\n        stack: Python\n      - path: cli\n        kind: app\n        stack: shell\n${entry('shop-old', 'old', 'go', 'internal', `    url: ${old}\n`)}`;
  w.createPrincipal({ 'repos.yaml': text });

  let r = w.run(['plan']);
  ok('addresses: the address of a child follows the origin of the principal and its owner', r.out.includes(`endereço: ${w.barePath('other/shop-lib')}`) && r.out.includes(`endereço: ${old}`), r.out);
  ok('addresses: by hand, plan says whom to ask', r.out.includes('peça o repositório shop-lib a quem cria') && !r.out.includes('gh '), r.out);
  writeFile(w.principal, 'repos.yaml', text.replace('via: hand', 'via: direct'));
  r = w.run(['plan']);
  ok('addresses: direct, off GitHub, plan names the address to create', r.out.includes(`crie ${w.barePath('other/shop-lib')} pelo meio`), r.out);
  w.git(w.principal, 'checkout', '--quiet', '--', 'repos.yaml');

  w.bare('other/shop-lib');
  w.born('legacy/old-name', { 'main.go': 'package main\n', 'CODING_STANDARDS.md': '# Ours\n' });
  r = w.run(['apply', '--standards', 'python=acme-python', 'SHELL=acme-shell', 'rust=none']);
  ok('addresses: apply exits 0', r.code === 0, r.out);
  ok('addresses: .gitmodules has the address relative to another owner, and the url as given', has(w.read('.gitmodules'), 'url = ../../other/shop-lib.git\n', `url = ${old}\n`) && fs.statSync(path.join(w.principal, 'lib/.git')).isFile(), w.read('.gitmodules'));
  ok('addresses: the principal gets the block of many and the files of code', has(w.read('AGENTS.md'), '## Repositórios', '| `.` | `shop` |', '| `lib/` | `shop-lib` |', '## Gate', 'os tickets. Guarda também o código da linha `.` da tabela. O resto do código mora') && w.exists('CODING_STANDARDS.md'), w.read('AGENTS.md'));
  const lib = w.read('lib/CODING_STANDARDS.md');
  ok('addresses: --standards matches the stack in any case, and names what matches none', has(lib, '- **`Python`** (`src/`): siga a skill `acme-python`, instalada neste ambiente.', '- **`shell`** (`cli/`): siga a skill `acme-shell`, instalada neste ambiente.')
    && w.read('CODING_STANDARDS.md').includes('- **`python`**: siga a skill `acme-python`,') && matches(r.out, /nenhum repositório usa a stack/g) === 1 && r.out.includes('a stack «rust»'), lib);
  ok('addresses: a child with parts leaves the stacks to their table', !w.read('lib/AGENTS.md').includes('Stack: `') && w.read('lib/AGENTS.md').includes('| `src/` | aplicação | Python |'), w.read('lib/AGENTS.md'));
  ok('addresses: standards that were there are left alone', w.read('old/CODING_STANDARDS.md') === '# Ours\n');
  r = w.run(['check']);
  ok('addresses: check passes with three gates pending', r.code === 0 && matches(r.out, /gate: pendente/g) === 3, r.out);
  w.safe();
}

// A host in sha256 and a machine that would choose sha1. A submodule has to have the algorithm of the principal, and
// every repository the one of its host: the child is born in it, and what differs is refused before anything is brought.
function hashes() {
  const w = world('hashes', { github: true, hash: 'sha256' });
  w.createPrincipal({ 'repos.yaml': THREE });
  const format = (world_, folder) => world_.git(path.join(world_.principal, folder), 'rev-parse', '--show-object-format');
  let r = w.run(['plan']);
  ok('hashes: plan names the algorithm each submodule has to be born with', format(w, '.') === 'sha256' && matches(r.out, /^ {2}algoritmo de hash: sha256, o do principal/gm) === 3, r.out);
  ok('hashes: on a host that gives no choice, the command to create names none', matches(r.out, /gh repo create /g) === 3 && !r.out.includes('--hash-algorithm'), r.out);
  w.bare('shop-api');
  w.bare('shop-infra');
  w.bareAs('shop-web', 'sha1');
  r = w.run(['plan']);
  ok('hashes: plan says apply will refuse the one of another algorithm', matches(r.out, /apply: recusa: /g) === 1 && r.out.includes('apply: recusa: shop-web usa sha1, e o principal usa sha256'), r.out);
  r = w.run(['apply']);
  ok('hashes: apply refuses it, naming both algorithms, and brings nothing', r.code === 1 && r.last.includes('shop-web') && !r.last.includes('shop-api') && r.out.includes('erro: shop-web usa sha1, e o principal usa sha256') && !w.exists('web'), r.out);
  ok('hashes: the others are born in the algorithm of the host, not in the one of this machine', format(w, 'api') === 'sha256' && format(w, 'infra') === 'sha256' && has(w.read('.gitmodules'), 'path = api', 'path = infra') && !w.read('.gitmodules').includes('path = web'), r.out);
  r = w.run(['check']);
  ok('hashes: check fails on it alone, and says why', r.code === 1 && matches(r.out, /^falha /gm) === 1 && /^falha +shop-web: usa sha1, e o principal usa sha256/m.test(r.out), r.out);
  // the owner has it created again, in the algorithm of the principal
  fs.rmSync(w.barePath('shop-web'), { recursive: true });
  w.bare('shop-web');
  r = w.run(['apply']);
  ok('hashes: created again in the algorithm of the principal, it is linked', r.code === 0 && format(w, 'web') === 'sha256' && w.read('.gitmodules').includes('path = web'), r.out);
  r = w.run(['check']);
  ok('hashes: check passes', r.code === 0 && /^setup: 0 falhas, 0 avisos,/.test(r.last), r.out);
  w.safe();

  // with clones nothing ties a child to the principal, only to its own host
  const c = world('hashes-clone');
  c.createPrincipal({ 'repos.yaml': yaml('clone', 'direct', API + child('shop-web', 'web', 'app', 'nextjs')) });
  r = c.run(['plan']);
  ok('hashes: with clones, plan names no algorithm', r.code === 0 && matches(r.out, /^ {2}visibilidade: /gm) === 2 && !r.out.includes('algoritmo de hash'), r.out);
  c.bareAs('shop-api', 'sha256');
  c.bare('shop-web');
  const web = path.join(c.principal, 'web');
  c.git(c.principal, 'init', '--quiet', '-b', 'main', '--object-format=sha256', 'web');
  c.git(web, 'remote', 'add', 'origin', c.barePath('shop-web'));
  r = c.run(['plan']);
  ok('hashes: plan refuses only the folder that is not in the algorithm of its host', matches(r.out, /apply: recusa: /g) === 1 && r.out.includes('apply: recusa: web/ usa sha256 aqui, e shop-web usa sha1 no host'), r.out);
  r = c.run(['apply']);
  ok('hashes: a clone is born in the algorithm of its host, whatever the principal uses', r.code === 1 && r.last.includes('shop-web') && !r.last.includes('shop-api') && format(c, 'api') === 'sha256' && format(c, '.') === 'sha1', r.out);
  ok('hashes: the folder in another algorithm is refused and left as it was', r.out.includes('erro: web/ usa sha256 aqui, e shop-web usa sha1 no host') && fs.readdirSync(web).join() === '.git' && format(c, 'web') === 'sha256', r.out);
  r = c.run(['check']);
  ok('hashes: check says it too', r.code === 1 && /^falha +shop-web: web\/ usa sha256 aqui, e o repositório usa sha1 no host/m.test(r.out), r.out);
  c.safe();
}

module.exports = { safety, dirty, defects, grows, addresses, hashes };
