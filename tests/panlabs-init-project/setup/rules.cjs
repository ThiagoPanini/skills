// Usage: node setup/rules.cjs
// Every rule of repos.yaml has to refuse a wrong file, naming the field or the line, and the shapes a project can take
// have to pass. Each case is run through `setup.cjs validate`. No network.
'use strict';
const path = require('path');
const { SKILL, ok, done, world, writeFile } = require('./_fixtures.cjs');
const { parse } = require(path.join(SKILL, 'scripts', 'setup-lib', 'yaml.cjs'));
const { host, ownerAndName, sibling, choosesHash } = require(path.join(SKILL, 'scripts', 'setup-lib', 'git.cjs'));
const { howBorn } = require(path.join(SKILL, 'scripts', 'setup-lib', 'plan.cjs'));

const lines = (...all) => `${all.join('\n')}\n`;
const HEAD = lines('version: 2', 'owner: acme', 'umbrella: shop');
const CHILDREN = lines('link: submodule', 'create:', '  via: direct');
const repo = (name, path_, extra = [], base = ['kind: app', 'stack: python']) => lines(`  - name: ${name}`, `    path: ${path_}`, ...base.map((l) => `    ${l}`), '    visibility: public', `    purpose: O que ${name} entrega.`, ...extra.map((l) => `    ${l}`));
const API = repo('shop-api', 'api', ['after: []']);
const INFRA = repo('shop-infra', 'infra', ['after: [shop-api]'], ['kind: infra', 'stack: terraform']);
const BASE = `${HEAD}${CHILDREN}repos:\n${API}${INFRA}`;
const PARTS = ['parts:', '  - path: apps/web', '    kind: app', '    stack: nextjs', '  - path: infra', '    kind: infra', '    stack: terraform'];
const SINGLE = `${HEAD}repos:\n${repo('shop', '.')}`;
const SINGLE_PARTS = `${HEAD}repos:\n${repo('shop', '.', PARTS, [])}`;

const swap = (from, to, text = BASE) => {
  if (!text.includes(from)) throw new Error(`the base has no «${from}»`);
  return text.replace(from, to);
};

// [what, the file, a piece of the error it must give]
const REFUSED = [
  ['an empty file', '', 'version: precisa ser 2'],
  ['no version', swap('version: 2\n', ''), 'version: precisa ser 2'],
  ['version 1', swap('version: 2', 'version: 1'), '`path: .`'],
  ['version 3', swap('version: 2', 'version: 3'), 'version: precisa ser 2'],
  ['unknown key at the top', `${BASE}colour: blue\n`, 'colour: chave desconhecida'],
  ['no owner', swap('owner: acme\n', ''), 'owner: falta'],
  ['owner to be confirmed', swap('owner: acme', 'owner: a-confirmar'), 'owner: «a-confirmar» ainda é um marcador'],
  ['owner in angle brackets', swap('owner: acme', 'owner: <dono>'), 'ainda é um marcador'],
  ['owner todo', swap('owner: acme', 'owner: TODO'), 'ainda é um marcador'],
  ['no umbrella', swap('umbrella: shop\n', ''), 'umbrella: falta'],
  ['no repos', HEAD, 'repos: precisa listar'],
  ['empty repos', `${HEAD}repos: []\n`, 'repos: precisa listar'],
  ['a repository that is text', `${HEAD}repos:\n  - shop\n`, 'repos[0]: precisa ser um repositório'],
  ['no name', swap('  - name: shop-api\n    path', '  - path'), 'repos[0].name: falta'],
  ['name with a space', swap('name: shop-api', 'name: shop api'), 'name: falta ou tem caractere'],
  ['name repeated', swap('name: shop-infra', 'name: shop-api'), 'name: repetido'],
  ['no path', swap('    path: api\n', ''), 'path: falta a pasta'],
  ['absolute path', swap('path: api', 'path: /srv/api'), 'caminho relativo'],
  ['path that climbs', swap('path: api', 'path: ../api'), 'não pode ter «..»'],
  ['path repeated', swap('path: infra', 'path: api'), '«api» repetido'],
  ['a child two folders deep', swap('path: api', 'path: apps/api'), 'fica numa pasta só'],
  ['path docs', swap('path: api', 'path: docs'), 'pasta do próprio principal'],
  ['path .github', swap('path: api', 'path: .github'), 'pasta do próprio principal'],
  ['path .git', swap('path: api', 'path: .git'), 'pasta do próprio principal'],
  ['two principals', swap('path: infra', 'path: .', swap('path: api', 'path: .')), 'só um repositório pode ter `path: .`'],
  ['principal with another name', swap('path: api', 'path: .'), 'o nome dela é o de `umbrella`'],
  ['child with the name of the principal', swap('name: shop-api', 'name: shop', swap('after: [shop-api]', 'after: []')), 'é o nome do principal'],
  ['wrong kind', swap('kind: app', 'kind: service'), 'kind: «service» não vale'],
  ['a map where a word goes', swap('    kind: app\n', '    kind:\n      of: app\n'), 'kind: precisa ser uma palavra só'],
  ['a map as the version', swap('version: 2', 'version:\n  major: 2'), 'version: precisa ser 2'],
  ['no kind', swap('    kind: app\n', ''), 'kind: falta'],
  ['no stack', swap('    stack: python\n', ''), 'stack: falta a stack'],
  ['wrong visibility', swap('visibility: public', 'visibility: secret'), 'visibility: «secret» não vale'],
  ['empty purpose', swap('purpose: O que shop-api entrega.', 'purpose: ""'), 'purpose: falta'],
  ['empty template', swap('after: []', 'template:'), 'template: está vazio'],
  ['unknown key in a repository', swap('after: []', 'branch: main'), 'branch: chave desconhecida'],
  ['one part', swap('  - path: infra\n        kind: infra\n        stack: terraform\n', '', SINGLE_PARTS), 'parts: precisa ter ao menos 2'],
  ['kind beside parts', swap('    visibility', '    kind: app\n    visibility', SINGLE_PARTS), 'kind: não vale junto com `parts`'],
  ['stack beside parts', swap('    visibility', '    stack: go\n    visibility', SINGLE_PARTS), 'stack: não vale junto com `parts`'],
  ['part with no stack', swap('        stack: nextjs\n', '', SINGLE_PARTS), 'parts[0].stack: falta'],
  ['part with no kind', swap('        kind: app\n', '', SINGLE_PARTS), 'parts[0].kind: falta'],
  ['part folders repeated', swap('path: infra', 'path: apps/web', SINGLE_PARTS), '«apps/web» repetido'],
  ['unknown key in a part', swap('        stack: nextjs', '        stack: nextjs\n        port: 3000', SINGLE_PARTS), 'port: chave desconhecida'],
  ['after an unknown name', swap('after: [shop-api]', 'after: [shop-web]'), '«shop-web» não está em `repos`'],
  ['after itself', swap('after: [shop-api]', 'after: [shop-infra]'), 'esperar por ele mesmo'],
  ['after in a circle', swap('after: []', 'after: [shop-infra]'), 'a ordem dá uma volta'],
  ['after is text', swap('after: [shop-api]', 'after: shop-api'), 'after: precisa ser uma lista'],
  ['infrastructure in two places', `${HEAD}${CHILDREN}repos:\n${repo('shop-api', 'api', PARTS, [])}${INFRA.replace('after: [shop-api]', 'after: []')}`, 'a infraestrutura já mora no repositório «shop-infra»'],
  ['no link', swap('link: submodule\n', ''), 'link: falta'],
  ['wrong link', swap('link: submodule', 'link: symlink'), 'link: «symlink» não vale'],
  ['link with no child', swap('repos:', 'link: clone\nrepos:', SINGLE), 'link: não vale'],
  ['no create', swap('create:\n  via: direct\n', ''), 'create: falta'],
  ['wrong via', swap('via: direct', 'via: terraform'), 'create.via: «terraform» não vale'],
  ['request with no address', swap('via: direct', 'via: request'), 'create.at: falta'],
  ['request with a wrong address', swap('via: direct', 'via: request\n  at: platform'), 'create.at: falta ou está errado'],
  ['address with no request', swap('via: direct', 'via: direct\n  at: acme/platform'), 'create.at: só vale'],
  ['unknown key in create', swap('via: direct', 'via: direct\n  who: me'), 'create.who: chave desconhecida'],
  ['create with no child', swap('repos:', 'create:\n  via: hand\nrepos:', SINGLE), 'create: não vale'],
  ['the key `fixed`, which is gone', `${BASE}fixed:\n  - Os workflows nunca mudam.\n`, 'fixed: chave desconhecida'],
  ['a tab', swap('  via: direct', '\tvia: direct'), 'linha 6: há um tab'],
  ['an anchor', swap('owner: acme', 'owner: &who acme'), 'linha 2:'],
  ['a block scalar', swap('purpose: O que shop-api entrega.', 'purpose: |'), 'usa algo que este arquivo não aceita'],
  ['a flow map', swap('create:\n  via: direct', 'create: {via: direct}'), 'linha 5:'],
  ['a value over two lines', swap('owner: acme', 'owner: acme\n  e outros'), 'linha 3: recuo inesperado'],
  ['a list with no indentation', `${HEAD}repos:\n- name: shop\n`, 'linha 5: item de lista fora do lugar'],
  ['an odd indentation', swap('  via: direct', '   via: direct'), 'linha 6: o recuo é de 2 em 2'],
  ['a quote left open', swap('owner: acme', 'owner: "acme'), 'linha 2: falta fechar as aspas'],
  ['a list left open', swap('after: [shop-api]', 'after: [shop-api'), 'falta fechar a lista'],
  ['a key twice', swap('owner: acme', 'owner: acme\nowner: other'), 'linha 3: a chave «owner» está repetida'],
];

const ACCEPTED = [
  ['one repository', SINGLE],
  ['one repository with parts', SINGLE_PARTS],
  ['submodules', BASE],
  ['clones born by request', swap('link: submodule', 'link: clone', swap('via: direct', 'via: request\n  at: acme/platform'))],
  ['code in the principal and in children', `${HEAD}${CHILDREN}repos:\n${repo('shop', '.')}${API.replace('after: []', 'after: [shop]')}${INFRA}`],
  ['comments, quotes and an address of its own', `# a comment\n${swap('owner: acme', "owner: 'acme'  # the account", swap('after: []', 'url: git@host:other/api.git # elsewhere\n    after: []', swap('purpose: O que shop-api entrega.', 'purpose: Isto: a API # não é comentário entre aspas')))}`],
];

const w = world('rules');
writeFile(w.dir, 'repo/.keep', '');
const root = path.join(w.dir, 'repo');
w.git(root, 'init', '--quiet');
const validate = (text) => {
  writeFile(root, 'repos.yaml', text);
  return w.run(['validate'], { root });
};
for (const [what, text, piece] of REFUSED) {
  const r = validate(text);
  ok(`refuses ${what}`, r.code === 2 && r.lines.some((l) => l.startsWith('erro: ') && l.includes(piece)), `wanted «${piece}», got (${r.code}):\n${r.out}`);
}
for (const [what, text] of ACCEPTED) {
  const r = validate(text);
  ok(`accepts ${what}`, r.code === 0 && r.lines[0] === 'repos.yaml: 0 erros', r.out);
}
const doc = parse("purpose: It's a: test # gone\nsaid: \"a # \\\"b\\\"\"\nlist: [a, 'b, c', \"d\"]\nnone: []\nseq:\n  - 'It''s'\n  - with: 1\n    also: x#y\n");
ok('the parser reads colons, quotes, comments and lists as written', doc.purpose === "It's a: test" && doc.said === 'a # "b"' && doc.list.join('|') === 'a|b, c|d' && doc.none.length === 0 && doc.seq[0] === "It's" && doc.seq[1].with === '1' && doc.seq[1].also === 'x#y', JSON.stringify(doc));
// the address of a child follows the shape of the origin of the principal
for (const [origin, child, where] of [
  ['https://github.com/o/shop.git', 'https://github.com/acme/api.git', 'github.com'],
  ['git@github.com:o/shop.git', 'git@github.com:acme/api.git', 'github.com'],
  ['ssh://git@host:2222/o/shop.git', 'ssh://git@host:2222/acme/api.git', 'host'],
  ['https://gitlab.example/g/o/shop', 'https://gitlab.example/g/acme/api.git', 'gitlab.example'],
  ['/x/host/o/shop.git', '/x/host/acme/api.git', ''],
]) {
  const got = [sibling(origin, 'acme', 'api'), host(origin), `${ownerAndName(origin).owner}/${ownerAndName(origin).name}`];
  ok(`addresses from ${origin}`, got[0] === child && got[1] === where && got[2] === 'o/shop', got.join(' '));
}
// whoever creates a repository chooses its hash algorithm only on github.com and GHE.com, and only a submodule has to
// be born with the one of the principal
for (const [origin, link, flag] of [
  ['https://github.com/o/shop.git', 'submodule', ' --hash-algorithm sha256'],
  ['git@github.com:o/shop.git', 'submodule', ' --hash-algorithm sha256'],
  ['https://acme.ghe.com/o/shop.git', 'submodule', ' --hash-algorithm sha256'],
  ['https://github.com/o/shop.git', 'clone', ''],
  ['https://github.example.com/o/shop.git', 'submodule', ''],
  ['https://notgithub.com/o/shop.git', 'submodule', ''],
]) {
  const project = { config: { owner: 'acme', link, create: { via: 'direct' } }, github: true, origin, format: 'sha256' };
  const got = howBorn(project, { name: 'api', visibility: 'private', purpose: 'A API.', url: sibling(origin, 'acme', 'api') }).join('\n');
  ok(`created on ${origin} as a ${link}, the command ${flag ? 'names the hash algorithm of the principal' : 'names no hash algorithm'}`,
    got === `gh repo create acme/api --private${flag} --description 'A API.'` && choosesHash(origin) === /^(https:\/\/|git@)(github\.com|acme\.ghe\.com)[:/]/.test(origin), got);
}
done();
